import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:5000/api";
const CLIENT_ENV_PATH = path.resolve(process.cwd(), "..", "client", ".env");

const parseEnvFile = (filePath) => {
  const content = fs.readFileSync(filePath, "utf8");
  const map = {};
  content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .forEach((line) => {
      const idx = line.indexOf("=");
      if (idx > 0) {
        const key = line.slice(0, idx);
        const value = line.slice(idx + 1);
        map[key] = value;
      }
    });
  return map;
};

const clientEnv = parseEnvFile(CLIENT_ENV_PATH);
const firebaseApiKey = clientEnv.VITE_FIREBASE_API_KEY;

if (!firebaseApiKey) {
  throw new Error("Missing VITE_FIREBASE_API_KEY in client/.env");
}

const parseServiceAccount = () => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch (err) {
    const decoded = Buffer.from(raw, "base64").toString("utf8");
    return JSON.parse(decoded);
  }
};

const getFirebaseAdmin = () => {
  if (getApps().length) return getApp();

  const serviceAccount = parseServiceAccount();
  if (serviceAccount) {
    return initializeApp({ credential: cert(serviceAccount) });
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return initializeApp();
  }

  throw new Error(
    "Firebase admin credentials not found. Set FIREBASE_SERVICE_ACCOUNT_JSON in server/.env or GOOGLE_APPLICATION_CREDENTIALS."
  );
};

const adminAuth = getAuth(getFirebaseAdmin());

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ensureHealth = async () => {
  const res = await fetch(`${API_BASE_URL}/health`);
  if (!res.ok) {
    throw new Error(`API health check failed (${res.status})`);
  }
};

const getIdTokenForRole = async ({ uid, email, name, role }) => {
  const customToken = await adminAuth.createCustomToken(uid, { email, name, role });
  const signInRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${firebaseApiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: customToken, returnSecureToken: true })
    }
  );

  const data = await signInRes.json();
  if (!signInRes.ok || !data.idToken) {
    throw new Error(`Failed to exchange custom token for role ${role}: ${data.error?.message || "unknown"}`);
  }

  return data.idToken;
};

const createAppSession = async ({ firebaseToken, role }) => {
  const res = await fetch(`${API_BASE_URL}/auth/session`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${firebaseToken}`
    },
    body: JSON.stringify({ role })
  });

  const data = await res.json();
  if (!res.ok || !data?.data?.token) {
    throw new Error(`JWT session creation failed for ${role}: ${data.message || "unknown"}`);
  }

  return data.data.token;
};

const api = async ({ token, method, path: endpoint, body }) => {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(`${method} ${endpoint} failed (${res.status}): ${data.message || "unknown"}`);
  }

  return data;
};

const run = async () => {
  const report = [];
  const add = (step, status, details = "") => report.push({ step, status, details });

  try {
    await ensureHealth();
    add("API health", "PASS");

    const faculty = {
      role: "faculty",
      firebaseToken: await getIdTokenForRole({
        uid: "smoke-faculty",
        email: "harinijagadeesh17@gmail.com",
        name: "Smoke Faculty",
        role: "faculty"
      })
    };
    faculty.token = await createAppSession({ firebaseToken: faculty.firebaseToken, role: faculty.role });
    add("Faculty auth", "PASS");

    const student = {
      role: "student",
      firebaseToken: await getIdTokenForRole({
        uid: "smoke-student",
        email: "smoke.student@bitsathy.ac.in",
        name: "Smoke Student",
        role: "student"
      })
    };
    student.token = await createAppSession({ firebaseToken: student.firebaseToken, role: student.role });
    add("Student auth", "PASS");

    const credits = {
      role: "credits_team",
      firebaseToken: await getIdTokenForRole({
        uid: "smoke-credits",
        email: "nalinijagadeesh15@gmail.com",
        name: "Smoke Credits",
        role: "credits_team"
      })
    };
    credits.token = await createAppSession({ firebaseToken: credits.firebaseToken, role: credits.role });
    add("Credits auth", "PASS");

    const unique = Date.now();

    const createdSkill = await api({
      token: faculty.token,
      method: "POST",
      path: "/faculty/skills",
      body: {
        name: `Smoke Skill ${unique}`,
        category: "programming",
        resources: []
      }
    });
    const skillId = createdSkill.data._id;
    add("Faculty create skill", "PASS", skillId);

    const createdQuestion = await api({
      token: faculty.token,
      method: "POST",
      path: "/faculty/questions",
      body: {
        question: "What is closure in JavaScript?",
        options: ["Runtime object", "Function with lexical scope", "Database lock", "Compiler phase"],
        correctAnswer: "Function with lexical scope",
        difficultyLevel: "easy",
        category: "javascript",
        questionType: "mcq"
      }
    });
    const questionId = createdQuestion.data._id;
    add("Faculty add question", "PASS", questionId);

    await api({
      token: faculty.token,
      method: "POST",
      path: "/faculty/create-assessment",
      body: {
        skill: skillId,
        title: "Smoke Level 1 Assessment",
        level: 1,
        assessmentType: "mcq",
        questions: [questionId],
        passPercentage: 70
      }
    });
    add("Faculty create assessment", "PASS");

    await api({
      token: student.token,
      method: "POST",
      path: "/student/select-skill",
      body: {
        skillIds: [skillId],
        careerInterests: ["Full Stack Developer"]
      }
    });
    add("Student select skill", "PASS");

    const assessments = await api({
      token: student.token,
      method: "GET",
      path: `/student/assessments?skillId=${skillId}`
    });

    if (!assessments.data.length) {
      throw new Error("No assessments found for newly created skill");
    }

    const assessmentId = assessments.data[0]._id;

    await api({
      token: student.token,
      method: "POST",
      path: "/student/submit-assessment",
      body: {
        assessmentId,
        score: 86,
        timeTakenInSeconds: 420
      }
    });
    add("Student submit assessment", "PASS");

    const cert = await api({
      token: student.token,
      method: "POST",
      path: "/student/submit-certification",
      body: {
        certificateTitle: "Smoke AWS Badge",
        platformName: "Coursera",
        level: "basic",
        proofFileUrl: "https://example.com/cert-proof"
      }
    });
    add("Student submit certification", "PASS", cert.data._id);

    const intern = await api({
      token: student.token,
      method: "POST",
      path: "/student/submit-internship",
      body: {
        companyName: "Smoke Corp",
        duration: "8 weeks",
        proofFileUrl: "https://example.com/intern-proof"
      }
    });
    add("Student submit internship", "PASS", intern.data._id);

    const proj = await api({
      token: student.token,
      method: "POST",
      path: "/student/submit-project",
      body: {
        skillType: "web_development",
        githubRepoLink: "https://github.com/example/smoke",
        liveProjectLink: "https://example.com/live",
        screenshotProofUrl: "https://example.com/screen"
      }
    });
    add("Student submit project", "PASS", proj.data._id);

    await sleep(300);

    const pending = await api({
      token: credits.token,
      method: "GET",
      path: "/credits/pending-submissions"
    });
    add("Credits fetch pending", "PASS");

    const certPending = pending.data.certifications.find((x) => x._id === cert.data._id);
    const internPending = pending.data.internships.find((x) => x._id === intern.data._id);
    const projPending = pending.data.projects.find((x) => x._id === proj.data._id);

    if (!certPending || !internPending || !projPending) {
      throw new Error("Pending submission set does not include newly submitted records");
    }

    await api({
      token: credits.token,
      method: "POST",
      path: "/credits/approve-submission",
      body: { submissionType: "certification", submissionId: cert.data._id }
    });

    await api({
      token: credits.token,
      method: "POST",
      path: "/credits/approve-submission",
      body: { submissionType: "internship", submissionId: intern.data._id }
    });

    await api({
      token: credits.token,
      method: "POST",
      path: "/credits/approve-submission",
      body: { submissionType: "project", submissionId: proj.data._id, creditPoints: 55 }
    });
    add("Credits approve submissions", "PASS");

    const studentDashboard = await api({
      token: student.token,
      method: "GET",
      path: "/student/dashboard"
    });

    const totalCredits = studentDashboard.data.totalCredits || 0;
    if (totalCredits <= 0) {
      throw new Error("Student total credits did not increase after approvals/assessment");
    }

    add("Student dashboard credit update", "PASS", `totalCredits=${totalCredits}`);

    console.log("\nE2E Smoke Report");
    report.forEach((item) => console.log(`- [${item.status}] ${item.step}${item.details ? ` (${item.details})` : ""}`));
    console.log("\nOverall: PASS");
    process.exit(0);
  } catch (error) {
    add("Smoke run error", "FAIL", error.message);
    console.log("\nE2E Smoke Report");
    report.forEach((item) => console.log(`- [${item.status}] ${item.step}${item.details ? ` (${item.details})` : ""}`));
    console.log("\nOverall: FAIL");
    process.exit(1);
  }
};

run();
