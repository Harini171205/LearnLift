import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Assessment } from "../models/Assessment.js";
import { Question } from "../models/Question.js";
import { Skill } from "../models/Skill.js";
import { Student } from "../models/Student.js";
import { Attempt } from "../models/Attempt.js";
import { Credit } from "../models/Credit.js";
import { ApiError } from "../utils/ApiError.js";
import { successResponse } from "../utils/apiResponse.js";

const sanitizeResources = (resources = []) =>
  resources
    .filter((item) => item && item.title && item.url && item.type)
    .map((item) => ({
      title: item.title.trim(),
      url: item.url.trim(),
      type: item.type
    }));

const categoryFromSection = (section) => {
  if (section === "core_subject") return "core subjects";
  return section;
};

export const addQuestion = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    category: req.body.category || categoryFromSection(req.body.section),
    level: Number(req.body.level) || 1,
    options: (req.body.options || []).filter((value) => String(value).trim())
  };

  if (payload.questionType === "mcq" && payload.options.length < 2) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "MCQ questions must include at least 2 options", {
      code: "VALIDATION_ERROR"
    });
  }

  const question = await Question.create({
    ...payload,
    createdBy: req.user.id
  });

  res.status(StatusCodes.CREATED).json(successResponse({ message: "Question added", data: question }));
});

export const getQuestions = asyncHandler(async (req, res) => {
  const { category, difficultyLevel, section, topic, language, level } = req.query;
  const filter = {};

  if (category) filter.category = category;
  if (difficultyLevel) filter.difficultyLevel = difficultyLevel;
  if (section) filter.section = section;
  if (topic) filter.topic = topic;
  if (language) filter.language = language;
  if (level) filter.level = Number(level);

  const questions = await Question.find(filter)
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });
  res.status(StatusCodes.OK).json(successResponse({ data: questions }));
});

export const updateQuestion = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (payload.section && !payload.category) {
    payload.category = categoryFromSection(payload.section);
  }
  if (payload.level !== undefined) {
    payload.level = Number(payload.level);
  }
  if (payload.options) {
    payload.options = payload.options.filter((value) => String(value).trim());
  }

  const question = await Question.findByIdAndUpdate(req.params.questionId, payload, { new: true })
    .populate("createdBy", "name email");
  if (!question) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Question not found", { code: "QUESTION_NOT_FOUND" });
  }

  res.status(StatusCodes.OK).json(successResponse({ message: "Question updated", data: question }));
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const question = await Question.findByIdAndDelete(req.params.questionId);
  if (!question) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Question not found", { code: "QUESTION_NOT_FOUND" });
  }

  await Assessment.updateMany({}, { $pull: { questions: question._id } });
  res.status(StatusCodes.OK).json(successResponse({ message: "Question deleted" }));
});

export const createAssessment = asyncHandler(async (req, res) => {
  const existingSkill = await Skill.findById(req.body.skill);
  if (!existingSkill) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Skill not found for assessment", { code: "SKILL_NOT_FOUND" });
  }

  const requestedQuestionIds = (req.body.questions || []).map(String).filter(Boolean);
  const uniqueQuestionIds = [...new Set(requestedQuestionIds)].slice(0, Number(req.body.questionCount) || 20);

  const overlappingAssessments = await Assessment.find({
    skill: req.body.skill,
    level: { $ne: req.body.level },
    questions: { $in: uniqueQuestionIds }
  }).select("level questions");

  if (overlappingAssessments.length > 0) {
    const usedQuestionIds = new Set(
      overlappingAssessments
        .flatMap((item) => item.questions || [])
        .map((questionId) => String(questionId))
    );
    const conflictingQuestionIds = uniqueQuestionIds.filter((questionId) => usedQuestionIds.has(questionId));

    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      "Question reuse is not allowed across levels for the same skill. Pick a unique question set for this level.",
      { code: "QUESTION_REUSE_NOT_ALLOWED", conflictingQuestionIds }
    );
  }

  const assessment = await Assessment.findOneAndUpdate(
    { skill: req.body.skill, level: req.body.level },
    {
      ...req.body,
      passPercentage: Number(req.body.passPercentage) || 80,
      questionCount: Number(req.body.questionCount) || 20,
      timeLimitMinutes: Number(req.body.timeLimitMinutes) || 30,
      questions: uniqueQuestionIds
    },
    { new: true, upsert: true }
  );

  res.status(StatusCodes.CREATED).json(successResponse({ message: "Assessment saved", data: assessment }));
});

export const overrideAttempt = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const { score, creditsAwarded, reviewNote = "" } = req.body;

  const attempt = await Attempt.findById(attemptId).populate("assessment", "passPercentage level title");
  if (!attempt) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Attempt not found", { code: "ATTEMPT_NOT_FOUND" });
  }

  const hasScoreUpdate = score !== undefined;
  const hasCreditsUpdate = creditsAwarded !== undefined;

  if (!hasScoreUpdate && !hasCreditsUpdate && !String(reviewNote).trim()) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Provide score, credits, or review note for override", {
      code: "INVALID_OVERRIDE_REQUEST"
    });
  }

  const originalScore = Number(attempt.score) || 0;
  const originalCredits = Number(attempt.creditsAwarded) || 0;

  if (hasScoreUpdate) {
    const nextScore = Number(score);
    attempt.score = Number.isNaN(nextScore) ? originalScore : Math.max(0, Math.min(100, nextScore));
    const passPercentage = Number(attempt.assessment?.passPercentage) || 80;
    attempt.passed = attempt.score >= passPercentage;
  }

  let nextCredits = originalCredits;
  if (hasCreditsUpdate) {
    const parsedCredits = Number(creditsAwarded);
    nextCredits = Number.isNaN(parsedCredits) ? originalCredits : Math.max(0, Math.round(parsedCredits));
    attempt.creditsAwarded = nextCredits;
  }

  const overrideEvent = {
    overriddenBy: req.user.id,
    overriddenAt: new Date(),
    reviewNote: String(reviewNote || "").trim(),
    previousScore: originalScore,
    newScore: Number(attempt.score) || 0,
    previousCredits: originalCredits,
    newCredits: nextCredits
  };

  const previousHistory = Array.isArray(attempt.metadata?.overrideHistory)
    ? attempt.metadata.overrideHistory
    : [];

  attempt.metadata = {
    ...(attempt.metadata || {}),
    override: overrideEvent,
    overrideHistory: [...previousHistory, overrideEvent]
  };

  const deltaCredits = nextCredits - originalCredits;
  if (hasCreditsUpdate) {
    const creditRecord = await Credit.findOne({
      student: attempt.student,
      sourceType: "assessment",
      sourceId: attempt._id
    });

    if (nextCredits > 0) {
      if (creditRecord) {
        creditRecord.points = nextCredits;
        creditRecord.remarks = `Faculty override for Level ${attempt.levelCompleted}${reviewNote ? `: ${String(reviewNote).trim()}` : ""}`;
        await creditRecord.save();
      } else {
        await Credit.create({
          student: attempt.student,
          sourceType: "assessment",
          sourceId: attempt._id,
          points: nextCredits,
          remarks: `Faculty override for Level ${attempt.levelCompleted}${reviewNote ? `: ${String(reviewNote).trim()}` : ""}`
        });
      }
    } else if (creditRecord) {
      await Credit.findByIdAndDelete(creditRecord._id);
    }

    if (deltaCredits !== 0) {
      const student = await Student.findById(attempt.student).select("totalCredits");
      if (student) {
        student.totalCredits = Math.max(0, (Number(student.totalCredits) || 0) + deltaCredits);
        await student.save();
      }
    }
  }

  await attempt.save();

  res.status(StatusCodes.OK).json(
    successResponse({
      message: "Attempt override applied",
      data: {
        attempt,
        deltaCredits,
        originalScore,
        originalCredits
      }
    })
  );
});

export const createSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.create({
    name: req.body.name.trim(),
    category: req.body.category,
    resources: sanitizeResources(req.body.resources),
    createdBy: req.user.id
  });

  res.status(StatusCodes.CREATED).json(successResponse({ message: "Skill created", data: skill }));
});

export const getSkills = asyncHandler(async (req, res) => {
  const skills = await Skill.find().populate("createdBy", "name email").sort({ createdAt: -1 });
  res.status(StatusCodes.OK).json(successResponse({ data: skills }));
});

export const updateSkill = asyncHandler(async (req, res) => {
  const updatePayload = {};
  if (req.body.name) updatePayload.name = req.body.name.trim();
  if (req.body.category) updatePayload.category = req.body.category;
  if (req.body.resources) updatePayload.resources = sanitizeResources(req.body.resources);

  const skill = await Skill.findByIdAndUpdate(req.params.skillId, updatePayload, { new: true });
  if (!skill) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Skill not found", { code: "SKILL_NOT_FOUND" });
  }

  res.status(StatusCodes.OK).json(successResponse({ message: "Skill updated", data: skill }));
});

export const deleteSkill = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndDelete(req.params.skillId);
  if (!skill) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Skill not found", { code: "SKILL_NOT_FOUND" });
  }

  await Assessment.deleteMany({ skill: req.params.skillId });

  res.status(StatusCodes.OK).json(successResponse({ message: "Skill and related assessments deleted" }));
});

export const getStudentProgress = asyncHandler(async (req, res) => {
  const students = await Student.find({ role: "student" }).select("name email totalCredits selectedSkills");
  const attempts = await Attempt.find()
    .populate("student", "name email")
    .populate({ path: "assessment", populate: { path: "skill", select: "name" } })
    .sort({ createdAt: -1 })
    .limit(200);

  const leaderboardMap = new Map();
  const skillBestMap = new Map();

  attempts
    .filter((attempt) => attempt.attemptNumber <= 3 && attempt.student?._id && attempt.assessment?.skill?._id)
    .forEach((attempt) => {
      const studentId = String(attempt.student._id);
      const skillId = String(attempt.assessment.skill._id);
      const skillKey = `${studentId}:${skillId}`;
      const existing = skillBestMap.get(skillKey);
      if (!existing || Number(attempt.score) > Number(existing.score)) {
        skillBestMap.set(skillKey, attempt);
      }
    });

  skillBestMap.forEach((attempt) => {
    const studentId = String(attempt.student._id);
    const current = leaderboardMap.get(studentId) || {
      _id: studentId,
      name: attempt.student.name,
      email: attempt.student.email,
      totalBestScore: 0,
      skillsCounted: 0,
      averageBestScore: 0
    };

    current.totalBestScore += Number(attempt.score) || 0;
    current.skillsCounted += 1;
    current.averageBestScore = Math.round(current.totalBestScore / current.skillsCounted);
    leaderboardMap.set(studentId, current);
  });

  const assessmentLeaderboard = [...leaderboardMap.values()].sort((a, b) => b.totalBestScore - a.totalBestScore);

  const overrideEvents = attempts.flatMap((attempt) => {
    const history = Array.isArray(attempt.metadata?.overrideHistory)
      ? attempt.metadata.overrideHistory
      : attempt.metadata?.override
        ? [attempt.metadata.override]
        : [];

    return history.map((entry) => ({
      attemptId: String(attempt._id),
      studentName: attempt.student?.name || "Student",
      studentEmail: attempt.student?.email || "",
      skillName: attempt.assessment?.skill?.name || "Skill",
      level: attempt.levelCompleted,
      attemptNumber: attempt.attemptNumber,
      overriddenBy: entry?.overriddenBy ? String(entry.overriddenBy) : "",
      overriddenAt: entry?.overriddenAt || null,
      reviewNote: entry?.reviewNote || "",
      previousScore: Number(entry?.previousScore ?? 0),
      newScore: Number(entry?.newScore ?? 0),
      previousCredits: Number(entry?.previousCredits ?? 0),
      newCredits: Number(entry?.newCredits ?? 0)
    }));
  });

  const overrideUserIds = [...new Set(overrideEvents.map((entry) => entry.overriddenBy).filter(Boolean))];
  const overrideUsers = overrideUserIds.length
    ? await Student.find({ _id: { $in: overrideUserIds } }).select("name email")
    : [];
  const overrideUserMap = new Map(overrideUsers.map((user) => [String(user._id), user]));

  const overrideAudit = overrideEvents
    .map((entry) => ({
      ...entry,
      overriddenByName: overrideUserMap.get(entry.overriddenBy)?.name || "Faculty",
      overriddenByEmail: overrideUserMap.get(entry.overriddenBy)?.email || ""
    }))
    .sort((a, b) => new Date(b.overriddenAt || 0) - new Date(a.overriddenAt || 0));

  res.status(StatusCodes.OK).json({
    ...successResponse({
      data: {
        students,
        recentAttempts: attempts,
        assessmentLeaderboard,
        overrideAudit
      }
    })
  });
});
