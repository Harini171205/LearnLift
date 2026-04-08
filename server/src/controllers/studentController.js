import { StatusCodes } from "http-status-codes";
import fs from "fs";
import path from "path";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Assessment } from "../models/Assessment.js";
import { Attempt } from "../models/Attempt.js";
import { Certification } from "../models/Certification.js";
import { CompetitionSubmission } from "../models/CompetitionSubmission.js";
import { Internship } from "../models/Internship.js";
import { Opportunity } from "../models/Opportunity.js";
import { ProjectSubmission } from "../models/ProjectSubmission.js";
import { Skill } from "../models/Skill.js";
import { Student } from "../models/Student.js";
import { Question } from "../models/Question.js";
import {
  getAssessmentCredits,
  getInternshipCredits
} from "../utils/creditCalculator.js";
import { executeAgainstTestCases, isSupportedProgrammingLanguage } from "../utils/codeExecution.js";

const PASS_PERCENTAGE = 80;
const ASSESSMENT_VIDEO_DIR = path.join(process.cwd(), "uploads", "assessment-videos");

if (!fs.existsSync(ASSESSMENT_VIDEO_DIR)) {
  fs.mkdirSync(ASSESSMENT_VIDEO_DIR, { recursive: true });
}

const shuffle = (list = []) => {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }
  return copy;
};

export const getSkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find().populate("createdBy", "name email").sort({ category: 1, name: 1 });
  res.status(StatusCodes.OK).json({ success: true, data: skills });
});

export const getSkillContent = asyncHandler(async (req, res) => {
  const skill = await Skill.findById(req.params.skillId).populate("createdBy", "name email");
  if (!skill) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Skill not found" });
  }

  res.status(StatusCodes.OK).json({ success: true, data: skill });
});

export const selectSkills = asyncHandler(async (req, res) => {
  const { skillIds = [], careerInterests = [] } = req.body;

  const student = await Student.findByIdAndUpdate(
    req.user.id,
    { selectedSkills: skillIds, careerInterests },
    { new: true }
  ).populate("selectedSkills");

  res.status(StatusCodes.OK).json({ success: true, data: student });
});

export const getAssessments = asyncHandler(async (req, res) => {
  const { skillId } = req.query;
  const student = await Student.findById(req.user.id).select("selectedSkills");
  const selectedSkills = Array.isArray(student?.selectedSkills) ? student.selectedSkills : [];
  const filter = skillId
    ? { skill: skillId, isActive: true }
    : selectedSkills.length > 0
      ? { skill: { $in: selectedSkills }, isActive: true }
      : { isActive: true };

  const assessments = await Assessment.find(filter)
    .populate("skill", "name category")
    .populate("questions", "question difficultyLevel category questionType topic language section options sampleTestCaseInput expectedOutput openTestCases")
    .sort({ level: 1 });

  const attempts = await Attempt.find({ student: req.user.id, assessment: { $in: assessments.map((item) => item._id) } })
    .select("assessment metadata.questionIds")
    .lean();

  const usedQuestionMap = attempts.reduce((acc, attempt) => {
    const key = String(attempt.assessment);
    const usedSet = acc.get(key) || new Set();
    (attempt.metadata?.questionIds || []).forEach((questionId) => usedSet.add(String(questionId)));
    acc.set(key, usedSet);
    return acc;
  }, new Map());

  const assessmentPayload = assessments.map((assessmentDoc) => {
    const assessment = assessmentDoc.toObject();
    const questionCount = Math.max(1, Number(assessment.questionCount) || 20);
    const allQuestions = Array.isArray(assessment.questions) ? assessment.questions : [];
    const uniqueQuestions = allQuestions.filter(
      (question, index, list) => list.findIndex((candidate) => String(candidate._id) === String(question._id)) === index
    );

    const usedQuestionIds = usedQuestionMap.get(String(assessment._id)) || new Set();
    const unseenQuestions = uniqueQuestions.filter((question) => !usedQuestionIds.has(String(question._id)));
    const seenQuestions = uniqueQuestions.filter((question) => usedQuestionIds.has(String(question._id)));

    const selectionPool = unseenQuestions.length >= questionCount
      ? shuffle(unseenQuestions)
      : [...shuffle(unseenQuestions), ...shuffle(seenQuestions)];

    return {
      ...assessment,
      questions: selectionPool.slice(0, Math.min(questionCount, uniqueQuestions.length))
    };
  });

  res.status(StatusCodes.OK).json({ success: true, data: assessmentPayload });
});

export const getAvailableOpportunities = asyncHandler(async (req, res) => {
  const filter = {
    isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gte: new Date() } }]
  };
  if (req.query.type) {
    filter.type = req.query.type;
  }

  const opportunities = await Opportunity.find(filter).sort({ type: 1, createdAt: -1 });
  res.status(StatusCodes.OK).json({ success: true, data: opportunities });
});

export const uploadAssessmentVideo = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Video file is required" });
  }

  const videoPath = `/uploads/assessment-videos/${req.file.filename}`;
  const videoUrl = `${req.protocol}://${req.get("host")}${videoPath}`;

  res.status(StatusCodes.CREATED).json({
    success: true,
    data: {
      videoUrl,
      video_url: videoUrl,
      fileName: req.file.filename
    }
  });
});

export const analyzeProctoringSample = asyncHandler(async (req, res) => {
  const faceCount = Math.max(0, Number(req.body?.faceCount ?? 0));
  const identityConfidenceRaw = req.body?.identityConfidence;
  const identityConfidence = Number.isFinite(Number(identityConfidenceRaw))
    ? Math.max(0, Math.min(1, Number(identityConfidenceRaw)))
    : null;
  const noFaceStreak = Math.max(0, Number(req.body?.noFaceStreak ?? 0));
  const multiFaceStreak = Math.max(0, Number(req.body?.multiFaceStreak ?? 0));
  const identityLowStreak = Math.max(0, Number(req.body?.identityLowStreak ?? 0));

  let riskScore = 0;
  const violations = [];

  if (faceCount === 0) {
    riskScore += 45;
    violations.push("no-face-detected");
  } else if (faceCount > 1) {
    riskScore += 65;
    violations.push("multiple-faces-detected");
  }

  if (identityConfidence !== null && identityConfidence < 0.55) {
    riskScore += 35;
    violations.push("identity-confidence-low");
  }

  if (noFaceStreak >= 3) {
    riskScore += 20;
  }
  if (multiFaceStreak >= 2) {
    riskScore += 25;
  }
  if (identityLowStreak >= 3) {
    riskScore += 15;
  }

  const autoSubmit = noFaceStreak >= 4 || multiFaceStreak >= 3;
  const requiresReview = riskScore >= 50 || violations.length > 0 || identityLowStreak >= 2;
  const attentionReason = autoSubmit
    ? (multiFaceStreak >= 3 ? "multiple-faces-persisted" : "no-face-persisted")
    : requiresReview
      ? violations[0] || "proctoring-alert"
      : "";

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      faceCount,
      identityConfidence,
      riskScore,
      violations,
      decision: {
        autoSubmit,
        requiresReview,
        attentionReason
      }
    }
  });
});

export const submitAssessment = asyncHandler(async (req, res) => {
  const { assessmentId, score, timeTakenInSeconds, metadata = {} } = req.body;

  const assessment = await Assessment.findById(assessmentId).populate("questions");
  if (!assessment) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Assessment not found" });
  }

  const questionLimit = Math.max(1, Number(assessment.questionCount) || 20);
  const allAssessmentQuestions = Array.isArray(assessment.questions)
    ? assessment.questions
    : [];
  const assessmentQuestions = allAssessmentQuestions.slice(0, questionLimit);

  let evaluatedScore = Number(score) || 0;
  let correctAnswers = 0;
  let totalQuestions = assessmentQuestions.length;

  if (assessment.assessmentType === "mcq") {
    const submittedAnswers = metadata.answers || metadata.selectedOptions || {};
    const submittedQuestionIds = Array.isArray(metadata.questionIds)
      ? metadata.questionIds.map((questionId) => String(questionId))
      : [];

    const questionMap = new Map(allAssessmentQuestions.map((question) => [String(question._id), question]));
    const evaluationQuestions = submittedQuestionIds.length > 0
      ? submittedQuestionIds
        .map((questionId) => questionMap.get(questionId))
        .filter(Boolean)
      : assessmentQuestions;

    totalQuestions = evaluationQuestions.length;

    correctAnswers = evaluationQuestions.reduce((count, question, index) => {
      const submittedValue = submittedAnswers[index] ?? submittedAnswers[String(index)] ?? submittedAnswers[String(question._id)];
      return String(submittedValue || "").trim() === String(question.correctAnswer || "").trim()
        ? count + 1
        : count;
    }, 0);
    evaluatedScore = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  }

  let hiddenProgrammingPass = false;
  if (assessment.assessmentType === "programming") {
    const programmingMeta = metadata.programming || {};
    const hiddenTotal = Number(programmingMeta.hiddenTestCasesTotal || 0);
    const hiddenPassed = Number(programmingMeta.hiddenTestCasesPassed || 0);
    const totalCount = Number(programmingMeta.totalCount || 0);
    const passedCount = Number(programmingMeta.passedCount || 0);

    if (hiddenTotal > 0) {
      totalQuestions = hiddenTotal;
      correctAnswers = Math.max(0, Math.min(hiddenPassed, hiddenTotal));
      evaluatedScore = Math.round((correctAnswers / hiddenTotal) * 100);
      hiddenProgrammingPass = hiddenPassed === hiddenTotal;
    } else if (totalCount > 0) {
      totalQuestions = totalCount;
      correctAnswers = Math.max(0, Math.min(passedCount, totalCount));
      evaluatedScore = Math.round((correctAnswers / totalCount) * 100);
      hiddenProgrammingPass = passedCount === totalCount;
    }
  }

  const previousAttempts = await Attempt.find({
    student: req.user.id,
    assessment: assessmentId
  });

  const attemptNumber = previousAttempts.length + 1;
  const passed = assessment.assessmentType === "programming"
    ? hiddenProgrammingPass
    : evaluatedScore >= Math.max(PASS_PERCENTAGE, Number(assessment.passPercentage) || PASS_PERCENTAGE);
  const alreadyCredited = previousAttempts.some((attemptItem) => attemptItem.creditsAwarded > 0);
  const isEligibleForCredits = attemptNumber <= 3 && passed && !alreadyCredited;
  const customCredits = Math.max(0, Number(assessment.creditPoints) || 0);
  const requestedCredits = isEligibleForCredits
    ? (customCredits > 0 ? customCredits : getAssessmentCredits(Number(assessment.level) || 1, true))
    : 0;
  const shouldSendToCreditsReview = passed && requestedCredits > 0;
  const videoUrl = String(
    req.body?.videoUrl
    || req.body?.video_url
    || metadata?.videoUrl
    || metadata?.video_url
    || metadata?.proctoring?.videoUrl
    || metadata?.proctoring?.video_url
    || ""
  ).trim();
  const proctoringSummary = metadata?.proctoring?.aiSummary || {};
  const samplesAnalyzed = Math.max(0, Number(proctoringSummary.samplesAnalyzed || 0));
  const noFaceEvents = Math.max(0, Number(proctoringSummary.noFaceEvents || 0));
  const multiFaceEvents = Math.max(0, Number(proctoringSummary.multiFaceEvents || 0));
  const identityLowEvents = Math.max(0, Number(proctoringSummary.identityLowEvents || 0));
  const highestRiskScore = Math.max(0, Number(proctoringSummary.highestRiskScore || 0));
  const finalRiskScore = Math.max(0, Number(proctoringSummary.finalRiskScore || 0));
  const lastIdentityConfidence = Number.isFinite(Number(proctoringSummary.lastIdentityConfidence))
    ? Math.max(0, Math.min(1, Number(proctoringSummary.lastIdentityConfidence)))
    : null;
  const latestAlert = String(proctoringSummary.latestAlert || "").trim();
  const aiReviewRequired = (
    samplesAnalyzed > 0
    && (
      multiFaceEvents > 0
      || noFaceEvents >= 2
      || identityLowEvents >= 3
      || highestRiskScore >= 60
    )
  );
  const reviewFeedbackSuffix = aiReviewRequired
    ? " AI proctoring flagged this attempt for manual verification."
    : "";

  const attempt = await Attempt.create({
    student: req.user.id,
    assessment: assessmentId,
    attemptNumber,
    score: evaluatedScore,
    timeTakenInSeconds,
    levelCompleted: Number(assessment.level) || 1,
    passed,
    creditsAwarded: 0,
    requestedCredits: shouldSendToCreditsReview ? requestedCredits : 0,
    reviewStatus: shouldSendToCreditsReview ? "pending" : "rejected",
    videoUrl: shouldSendToCreditsReview ? videoUrl : "",
    video_url: shouldSendToCreditsReview ? videoUrl : "",
    reviewFeedback: shouldSendToCreditsReview
      ? ""
      : passed
        ? "Credit review skipped: attempt is not credit-eligible."
        : "Credit review skipped: score below pass percentage.",
    aiReviewRequired,
    proctoring: {
      samplesAnalyzed,
      noFaceEvents,
      multiFaceEvents,
      identityLowEvents,
      highestRiskScore,
      finalRiskScore,
      lastIdentityConfidence,
      latestAlert
    },
    metadata
  });

  if (aiReviewRequired && !shouldSendToCreditsReview) {
    attempt.reviewFeedback = `${attempt.reviewFeedback}${reviewFeedbackSuffix}`.trim();
    await attempt.save();
  }

  res.status(StatusCodes.CREATED).json({
    success: true,
    data: {
      attempt,
      passed,
      score: evaluatedScore,
      correctAnswers,
      totalQuestions,
      creditsAwarded: 0,
      requestedCredits: shouldSendToCreditsReview ? requestedCredits : 0,
      reviewStatus: shouldSendToCreditsReview ? "pending" : "rejected",
      aiReviewRequired,
      creditsEligible: isEligibleForCredits,
      message: shouldSendToCreditsReview
        ? "Assessment submitted successfully. Credit is pending review by the Credits Team."
        : passed
          ? "Assessment submitted successfully. This attempt is not eligible for credits review."
          : "Assessment submitted successfully. Score is below pass percentage, so it was not sent for credits review."
    }
  });
});

export const submitCertification = asyncHandler(async (req, res) => {
  const { opportunityId, proofFileUrl } = req.body;
  const opportunity = await Opportunity.findOne({ _id: opportunityId, type: "certification", isActive: true });

  if (!opportunity) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Certification opportunity not found" });
  }

  const certification = await Certification.create({
    student: req.user.id,
    opportunity: opportunity._id,
    certificateTitle: opportunity.title,
    platformName: opportunity.providerName,
    level: opportunity.level || "basic",
    proofFileUrl
  });

  res.status(StatusCodes.CREATED).json({ success: true, data: certification });
});

export const submitInternship = asyncHandler(async (req, res) => {
  const { opportunityId, proofFileUrl } = req.body;
  const opportunity = await Opportunity.findOne({ _id: opportunityId, type: "internship", isActive: true });

  if (!opportunity) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Internship opportunity not found" });
  }

  const internship = await Internship.create({
    student: req.user.id,
    opportunity: opportunity._id,
    internshipTitle: opportunity.title,
    companyName: opportunity.providerName,
    duration: opportunity.duration || "Not specified",
    proofFileUrl
  });

  res.status(StatusCodes.CREATED).json({ success: true, data: internship });
});

export const submitCompetition = asyncHandler(async (req, res) => {
  const { opportunityId, proofFileUrl, achievementNote = "" } = req.body;
  const opportunity = await Opportunity.findOne({ _id: opportunityId, type: "competition", isActive: true });

  if (!opportunity) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Competition opportunity not found" });
  }

  const competitionSubmission = await CompetitionSubmission.create({
    student: req.user.id,
    opportunity: opportunity._id,
    competitionTitle: opportunity.title,
    organizerName: opportunity.providerName,
    achievementNote,
    proofFileUrl
  });

  res.status(StatusCodes.CREATED).json({ success: true, data: competitionSubmission });
});

export const submitProjectProof = asyncHandler(async (req, res) => {
  const { projectTitle, skillType, githubRepoLink, liveProjectLink = "", screenshotProofUrl = "" } = req.body;

  const projectSubmission = await ProjectSubmission.create({
    student: req.user.id,
    projectTitle,
    skillType,
    githubRepoLink,
    liveProjectLink,
    screenshotProofUrl
  });

  res.status(StatusCodes.CREATED).json({ success: true, data: projectSubmission });
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.user.id).populate("selectedSkills", "name category");
  const attempts = await Attempt.find({ student: req.user.id })
    .populate({ path: "assessment", populate: { path: "skill", select: "name" } })
    .sort({ createdAt: -1 });
  const certifications = await Certification.find({ student: req.user.id }).sort({ createdAt: -1 });
  const internships = await Internship.find({ student: req.user.id }).sort({ createdAt: -1 });
  const competitions = await CompetitionSubmission.find({ student: req.user.id }).sort({ createdAt: -1 });
  const projectSubmissions = await ProjectSubmission.find({ student: req.user.id }).sort({ createdAt: -1 });

  const levelProgress = Array.from({ length: 10 }, (_, index) => index + 1).map((level) => {
    const levelAttempts = attempts.filter((a) => a.levelCompleted === level);
    const passCount = levelAttempts.filter((a) => a.passed).length;
    return {
      level,
      totalAttempts: levelAttempts.length,
      passed: passCount,
      completionPercentage: levelAttempts.length ? Math.round((passCount / levelAttempts.length) * 100) : 0
    };
  });

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      student,
      levelProgress,
      attempts,
      certifications,
      internships,
      competitions,
      projectSubmissions,
      totalCredits: student?.totalCredits || 0
    }
  });
});

export const getStudentFullDetails = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  // Fetch base student data
  const student = await Student.findById(studentId)
    .populate("selectedSkills", "name category")
    .lean();

  if (!student) {
    return res.status(StatusCodes.NOT_FOUND).json({
      success: false,
      message: "Student not found"
    });
  }

  // Fetch all attempts with full assessment & skill info
  const attempts = await Attempt.find({ student: studentId })
    .populate({
      path: "assessment",
      populate: { path: "skill", select: "name category" },
      select: "skill title level assessmentType"
    })
    .sort({ createdAt: -1 });

  // Calculate programming stats
  let programmingAttempts = 0;
  let programmingPassed = 0;
  let testCasesSuccess = 0;
  attempts.forEach((att) => {
    if (att.assessment?.assessmentType === "programming") {
      programmingAttempts++;
      if (att.passed) programmingPassed++;
      // Estimate success rate from score
      testCasesSuccess += att.score || 0;
    }
  });
  const programmingStats = {
    totalAttempts: programmingAttempts,
    passed: programmingPassed,
    successRate: programmingAttempts > 0 ? Math.round(testCasesSuccess / programmingAttempts) : 0
  };

  // Fetch certifications
  const certifications = await Certification.find({ student: studentId })
    .populate("opportunity", "title provider")
    .sort({ createdAt: -1 });

  // Fetch internships
  const internships = await Internship.find({ student: studentId })
    .populate("opportunity", "title")
    .sort({ createdAt: -1 });

  // Fetch competitions
  const competitions = await CompetitionSubmission.find({ student: studentId })
    .sort({ createdAt: -1 });

  // Fetch projects
  const projects = await ProjectSubmission.find({ student: studentId })
    .sort({ createdAt: -1 });

  // Calculate skill progress
  const skillsMap = {};
  if (Array.isArray(student.selectedSkills)) {
    student.selectedSkills.forEach((skill) => {
      const skillId = String(skill._id);
      skillsMap[skillId] = {
        id: skillId,
        name: skill.name,
        category: skill.category,
        status: "ongoing",
        progress: 0
      };
    });
  }

  // Update skill status based on attempts
  attempts.forEach((att) => {
    if (att.assessment?.skill) {
      const skillId = String(att.assessment.skill._id);
      if (skillsMap[skillId]) {
        // If student passed level 10, mark as completed
        if (att.levelCompleted === 10 && att.passed) {
          skillsMap[skillId].status = "completed";
        } else if (att.levelCompleted < 10 && att.passed) {
          skillsMap[skillId].progress = (att.levelCompleted / 10) * 100;
        }
      }
    }
  });

  const skills = Object.values(skillsMap);
  const completedSkills = skills.filter((s) => s.status === "completed");
  const ongoingSkills = skills.filter((s) => s.status === "ongoing");
  const weakSkills = attempts
    .filter((a) => !a.passed)
    .map((a) => a.assessment?.skill?.name)
    .filter((name, idx, arr) => name && arr.indexOf(name) === idx)
    .slice(0, 3);

  // Calculate assessment summary
  const assessmentSummary = {
    totalTests: attempts.length,
    passed: attempts.filter((a) => a.passed).length,
    failed: attempts.filter((a) => !a.passed).length,
    averageScore: attempts.length > 0 ? Math.round(attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attempts.length) : 0,
    bestScore: attempts.length > 0 ? Math.max(...attempts.map((a) => a.score || 0)) : 0
  };

  // Calculate level progress
  const levelProgress = Array.from({ length: 10 }, (_, index) => index + 1).map((level) => {
    const levelAttempts = attempts.filter((a) => a.levelCompleted === level);
    const passCount = levelAttempts.filter((a) => a.passed).length;
    return {
      level,
      attempts: levelAttempts.length,
      passed: passCount,
      percentage: levelAttempts.length ? Math.round((passCount / levelAttempts.length) * 100) : 0
    };
  });

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      basicInfo: {
        id: student._id,
        name: student.name,
        email: student.email,
        registerNumber: student.registerNumber || "",
        department: student.department,
        year: student.year,
        lastLoginAt: student.lastLoginAt,
        createdAt: student.createdAt,
        isNewUser: student.isNewUser
      },
      academics: {
        cgpa: student.cgpa,
        attendance: student.attendance,
        totalCredits: student.totalCredits,
        assessmentCredits: student.assessmentCredits,
        certificationCredits: student.certificationCredits,
        internshipCredits: student.internshipCredits
      },
      assessmentSummary,
      programmingStats,
      levelProgress,
      attempts: attempts.map((att) => ({
        id: att._id,
        assessmentTitle: att.assessment?.title,
        skillName: att.assessment?.skill?.name,
        skillCategory: att.assessment?.skill?.category,
        level: att.assessment?.level,
        attemptNumber: att.attemptNumber,
        score: att.score,
        passed: att.passed,
        timeTakenSeconds: att.timeTakenInSeconds,
        creditsAwarded: att.creditsAwarded,
        createdAt: att.createdAt
      })),
      certifications: certifications.map((cert) => ({
        id: cert._id,
        title: cert.certificateTitle,
        platform: cert.platformName,
        level: cert.level,
        status: cert.status,
        creditsAssigned: cert.creditsAssigned,
        proofFileUrl: cert.proofFileUrl,
        createdAt: cert.createdAt
      })),
      internships: internships.map((internship) => ({
        id: internship._id,
        title: internship.internshipTitle,
        company: internship.companyName,
        duration: internship.duration,
        status: internship.status,
        creditsAssigned: internship.creditsAssigned,
        proofFileUrl: internship.proofFileUrl,
        createdAt: internship.createdAt
      })),
      competitions: competitions.map((comp) => ({
        id: comp._id,
        title: comp.competitionTitle,
        organizer: comp.organizerName,
        achievement: comp.achievementNote,
        status: comp.status,
        proofFileUrl: comp.proofFileUrl,
        createdAt: comp.createdAt
      })),
      projects: projects.map((proj) => ({
        id: proj._id,
        title: proj.projectTitle,
        skillType: proj.skillType,
        status: proj.status,
        proofFileUrl: proj.screenshotProofUrl,
        githubRepo: proj.githubRepoLink,
        liveDemo: proj.liveProjectLink,
        createdAt: proj.createdAt
      })),
      skills: {
        completed: completedSkills,
        ongoing: ongoingSkills,
        weak: weakSkills
      }
    }
  });
});

export const simulateProgrammingEvaluation = asyncHandler(async (req, res) => {
  const { code, language, expectedOutput, providedOutput } = req.body;

  // Placeholder logic until online judge API is integrated.
  const normalizedExpected = String(expectedOutput || "").trim();
  const normalizedProvided = String(providedOutput || "").trim();
  const passed = normalizedExpected && normalizedExpected === normalizedProvided;

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      language,
      codeLength: (code || "").length,
      passed,
      score: passed ? 100 : 40
    }
  });
});

const resolveProgrammingTestCases = (question) => {
  const openTestCases = Array.isArray(question?.openTestCases) ? question.openTestCases : [];
  const hiddenTestCases = Array.isArray(question?.hiddenTestCases) ? question.hiddenTestCases : [];

  // Backward compatibility for existing programming questions.
  if (openTestCases.length === 0 && hiddenTestCases.length === 0 && (question?.sampleTestCaseInput || question?.expectedOutput)) {
    return {
      open: [{ input: question.sampleTestCaseInput || "", output: question.expectedOutput || "" }],
      hidden: []
    };
  }

  return { open: openTestCases, hidden: hiddenTestCases };
};

export const runProgrammingCode = asyncHandler(async (req, res) => {
  const { questionId, language, sourceCode } = req.body;

  if (!String(sourceCode || "").trim()) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Code cannot be empty" });
  }

  if (!isSupportedProgrammingLanguage(language)) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Unsupported programming language" });
  }

  const question = await Question.findById(questionId).lean();
  if (!question || question.questionType !== "programming") {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Programming question not found" });
  }

  const { open } = resolveProgrammingTestCases(question);
  if (!open.length) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "No open test cases configured for this question" });
  }

  try {
    const execution = await executeAgainstTestCases({
      language,
      sourceCode,
      testCases: open
    });

    res.status(StatusCodes.OK).json({
      success: true,
      data: {
        questionId,
        language,
        passedCount: execution.passedCount,
        totalCount: execution.totalCount,
        testCaseResults: execution.results
      }
    });
  } catch (error) {
    res.status(StatusCodes.BAD_GATEWAY).json({
      success: false,
      message: error.message || "Code execution failed"
    });
  }
});

export const submitProgrammingCode = asyncHandler(async (req, res) => {
  const { questionId, language, sourceCode } = req.body;

  if (!String(sourceCode || "").trim()) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Code cannot be empty" });
  }

  if (!isSupportedProgrammingLanguage(language)) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Unsupported programming language" });
  }

  const question = await Question.findById(questionId).lean();
  if (!question || question.questionType !== "programming") {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Programming question not found" });
  }

  const { open, hidden } = resolveProgrammingTestCases(question);
  const combinedTestCases = [...open, ...hidden];
  if (!combinedTestCases.length) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "No test cases configured for this question" });
  }

  try {
    const execution = await executeAgainstTestCases({
      language,
      sourceCode,
      testCases: combinedTestCases
    });

    const openResults = execution.results.slice(0, open.length);
    const hiddenResults = execution.results.slice(open.length);

    res.status(StatusCodes.OK).json({
      success: true,
      data: {
        questionId,
        language,
        passedCount: execution.passedCount,
        totalCount: execution.totalCount,
        openTestCasesPassed: openResults.filter((item) => item.passed).length,
        openTestCasesTotal: open.length,
        hiddenTestCasesPassed: hiddenResults.filter((item) => item.passed).length,
        hiddenTestCasesTotal: hidden.length,
        openTestCaseResults: openResults,
        message: `${execution.passedCount} / ${execution.totalCount} test cases passed`
      }
    });
  } catch (error) {
    res.status(StatusCodes.BAD_GATEWAY).json({
      success: false,
      message: error.message || "Code submission failed"
    });
  }
});

export const awardInternshipCredits = asyncHandler(async (req, res) => {
  const { internshipId } = req.body;
  const internship = await Internship.findById(internshipId);

  if (!internship) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Internship not found" });
  }

  const points = getInternshipCredits();
  await Credit.create({
    student: internship.student,
    sourceType: "internship",
    sourceId: internship._id,
    points,
    remarks: "Credits for internship completion"
  });

  await Student.findByIdAndUpdate(internship.student, { $inc: { totalCredits: points } });

  res.status(StatusCodes.OK).json({ success: true, data: { points } });
});
