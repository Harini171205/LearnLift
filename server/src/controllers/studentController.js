import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Assessment } from "../models/Assessment.js";
import { Attempt } from "../models/Attempt.js";
import { Certification } from "../models/Certification.js";
import { CompetitionSubmission } from "../models/CompetitionSubmission.js";
import { Credit } from "../models/Credit.js";
import { Internship } from "../models/Internship.js";
import { Opportunity } from "../models/Opportunity.js";
import { ProjectSubmission } from "../models/ProjectSubmission.js";
import { Skill } from "../models/Skill.js";
import { Student } from "../models/Student.js";
import {
  getAssessmentCredits,
  getInternshipCredits
} from "../utils/creditCalculator.js";

const PASS_PERCENTAGE = 80;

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
  const filter = skillId
    ? { skill: skillId, isActive: true }
    : { skill: { $in: student?.selectedSkills || [] }, isActive: true };

  const assessments = await Assessment.find(filter)
    .populate("skill", "name category")
    .populate("questions", "question difficultyLevel category questionType topic language section options sampleTestCaseInput expectedOutput")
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

export const submitAssessment = asyncHandler(async (req, res) => {
  const { assessmentId, score, timeTakenInSeconds, metadata = {} } = req.body;

  const assessment = await Assessment.findById(assessmentId).populate("questions");
  if (!assessment) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Assessment not found" });
  }

  let evaluatedScore = Number(score) || 0;
  let correctAnswers = 0;
  let totalQuestions = assessment.questions?.length || 0;

  if (assessment.assessmentType === "mcq") {
    const submittedAnswers = metadata.answers || metadata.selectedOptions || {};
    correctAnswers = (assessment.questions || []).reduce((count, question, index) => {
      const submittedValue = submittedAnswers[index] ?? submittedAnswers[String(index)] ?? submittedAnswers[question._id?.toString()];
      return String(submittedValue || "").trim() === String(question.correctAnswer || "").trim()
        ? count + 1
        : count;
    }, 0);
    evaluatedScore = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  }

  const previousAttempts = await Attempt.find({
    student: req.user.id,
    assessment: assessmentId
  });

  const attemptNumber = previousAttempts.length + 1;
  const passed = evaluatedScore >= Math.max(PASS_PERCENTAGE, Number(assessment.passPercentage) || PASS_PERCENTAGE);
  const alreadyCredited = previousAttempts.some((attemptItem) => attemptItem.creditsAwarded > 0);
  const isEligibleForCredits = attemptNumber <= 3 && passed && !alreadyCredited;
  const creditsAwarded = getAssessmentCredits(assessment.level, isEligibleForCredits);

  const attempt = await Attempt.create({
    student: req.user.id,
    assessment: assessmentId,
    attemptNumber,
    score: evaluatedScore,
    timeTakenInSeconds,
    levelCompleted: assessment.level,
    passed,
    creditsAwarded,
    metadata
  });

  if (creditsAwarded > 0) {
    await Credit.create({
      student: req.user.id,
      sourceType: "assessment",
      sourceId: attempt._id,
      points: creditsAwarded,
      remarks: `Credits for passing Level ${assessment.level}`
    });

    await Student.findByIdAndUpdate(req.user.id, {
      $inc: { totalCredits: creditsAwarded }
    });
  }

  res.status(StatusCodes.CREATED).json({
    success: true,
    data: {
      attempt,
      passed,
      score: evaluatedScore,
      correctAnswers,
      totalQuestions,
      creditsAwarded,
      creditsEligible: attemptNumber <= 3,
      message:
        attemptNumber > 3
          ? "Practice attempt recorded. Level credits are only available within the first 3 attempts."
          : alreadyCredited && passed
            ? "Assessment submitted successfully. Credits were already awarded for this level."
            : "Assessment submitted successfully"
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
