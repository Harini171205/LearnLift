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

const sanitizeText = (value) => (typeof value === "string" ? value.trim() : "");

const sanitizeTestCases = (testCases = []) =>
  Array.isArray(testCases)
    ? testCases
      .filter((item) => item && (typeof item.input === "string" || typeof item.output === "string"))
      .map((item) => ({
        input: sanitizeText(item.input),
        output: sanitizeText(item.output)
      }))
    : [];

const categoryFromSection = (section) => {
  if (section === "core_subject") return "core subjects";
  return section;
};

export const addQuestion = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    category: req.body.category || categoryFromSection(req.body.section),
    level: Number(req.body.level) || 1,
    options: (req.body.options || []).filter((value) => String(value).trim()),
    openTestCases: sanitizeTestCases(req.body.openTestCases),
    hiddenTestCases: sanitizeTestCases(req.body.hiddenTestCases)
  };

  if (payload.questionType === "mcq" && payload.options.length < 2) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "MCQ questions must include at least 2 options", {
      code: "VALIDATION_ERROR"
    });
  }

  if (payload.questionType === "programming") {
    if (!payload.openTestCases.length || !payload.hiddenTestCases.length) {
      throw new ApiError(
        StatusCodes.BAD_REQUEST,
        "Programming questions require at least 1 visible test case and 1 hidden test case",
        { code: "PROGRAMMING_TEST_CASES_REQUIRED" }
      );
    }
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
  if (payload.openTestCases !== undefined) {
    payload.openTestCases = sanitizeTestCases(payload.openTestCases);
  }
  if (payload.hiddenTestCases !== undefined) {
    payload.hiddenTestCases = sanitizeTestCases(payload.hiddenTestCases);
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

  const assessmentType = String(req.body.assessmentType || "").toLowerCase();
  const parsedLevel = req.body.level === "" || req.body.level === null || req.body.level === undefined
    ? null
    : Number(req.body.level);

  if (assessmentType === "programming") {
    if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 10) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Programming assessments require a level between 1 and 10", {
        code: "INVALID_ASSESSMENT_LEVEL"
      });
    }
  }

  if (assessmentType !== "programming" && parsedLevel !== null && (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 10)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Assessment level must be between 1 and 10 when provided", {
      code: "INVALID_ASSESSMENT_LEVEL"
    });
  }

  const parsedLevels = Array.isArray(req.body.levels)
    ? [...new Set(req.body.levels.map((item) => String(item || "").trim()).filter(Boolean))]
    : [];
  const assessmentLevels = assessmentType === "mcq" && parsedLevels.length > 0 ? parsedLevels : [];

  const requestedQuestionCount = Number(req.body.questionCount);
  if (!Number.isInteger(requestedQuestionCount) || requestedQuestionCount <= 0) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "questionCount must be a positive integer", {
      code: "INVALID_QUESTION_COUNT"
    });
  }

  if (requestedQuestionCount > 20) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "questionCount cannot be greater than 20", {
      code: "QUESTION_COUNT_LIMIT_EXCEEDED"
    });
  }

  const requestedQuestionIds = (req.body.questions || []).map(String).filter(Boolean);
  const uniqueQuestionIds = [...new Set(requestedQuestionIds)].slice(0, requestedQuestionCount);

  if (uniqueQuestionIds.length !== requestedQuestionCount) {
    throw new ApiError(
      StatusCodes.BAD_REQUEST,
      `Select exactly ${requestedQuestionCount} question(s) to match questionCount.`,
      { code: "QUESTION_COUNT_MISMATCH" }
    );
  }

  const overlapFilter = {
    skill: req.body.skill,
    assessmentType,
    questions: { $in: uniqueQuestionIds }
  };

  if (parsedLevel !== null) {
    overlapFilter.level = { $ne: parsedLevel };
  }

  const overlappingAssessments = parsedLevel === null
    ? []
    : await Assessment.find(overlapFilter).select("level questions");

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
    {
      skill: req.body.skill,
      assessmentType,
      level: parsedLevel
    },
    {
      ...req.body,
      assessmentType,
      level: parsedLevel,
      levels: assessmentLevels,
      creditPoints: Math.max(0, Math.round(Number(req.body.creditPoints) || 0)),
      passPercentage: Number(req.body.passPercentage) || 80,
      questionCount: requestedQuestionCount,
      timeLimitMinutes: Number(req.body.timeLimitMinutes) || 30,
      questions: uniqueQuestionIds
    },
    { new: true, upsert: true }
  );

  res.status(StatusCodes.CREATED).json(successResponse({ message: "Assessment saved", data: assessment }));
});

export const getAssessments = asyncHandler(async (req, res) => {
  const assessments = await Assessment.find({})
    .populate("skill", "name category")
    .populate("questions", "section level questionType")
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean();

  res.status(StatusCodes.OK).json(successResponse({ data: assessments }));
});

export const updateAssessment = asyncHandler(async (req, res) => {
  const { assessmentId } = req.params;
  const payload = {};
  const existingAssessment = await Assessment.findById(assessmentId).select("creditPoints").lean();

  if (!existingAssessment) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Assessment not found", { code: "ASSESSMENT_NOT_FOUND" });
  }

  if (req.body.title !== undefined) payload.title = String(req.body.title || "").trim();
  if (req.body.creditPoints !== undefined) payload.creditPoints = Math.max(0, Math.round(Number(req.body.creditPoints) || 0));
  if (req.body.passPercentage !== undefined) payload.passPercentage = Number(req.body.passPercentage) || 80;
  if (req.body.timeLimitMinutes !== undefined) payload.timeLimitMinutes = Number(req.body.timeLimitMinutes) || 30;
  if (req.body.isActive !== undefined) payload.isActive = Boolean(req.body.isActive);
  if (Array.isArray(req.body.levels)) {
    payload.levels = [...new Set(req.body.levels.map((item) => String(item || "").trim()).filter(Boolean))];
  }
  if (req.body.questionCount !== undefined) {
    payload.questionCount = Number(req.body.questionCount);
  }
  if (Array.isArray(req.body.questions)) {
    payload.questions = [...new Set(req.body.questions.map((id) => String(id || "").trim()).filter(Boolean))];
  }

  if (!Object.keys(payload).length) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "No updatable fields provided", {
      code: "INVALID_ASSESSMENT_UPDATE"
    });
  }

  if (Array.isArray(payload.questions)) {
    if (payload.questions.length < 1) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "Assessment must contain at least one question", {
        code: "ASSESSMENT_QUESTIONS_REQUIRED"
      });
    }

    const foundQuestions = await Question.countDocuments({ _id: { $in: payload.questions } });
    if (foundQuestions !== payload.questions.length) {
      throw new ApiError(StatusCodes.BAD_REQUEST, "One or more selected questions are invalid", {
        code: "INVALID_ASSESSMENT_QUESTIONS"
      });
    }
  }

  const nextQuestionCount = payload.questionCount;
  if (nextQuestionCount !== undefined && !Number.isInteger(nextQuestionCount)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Question count must be an integer", {
      code: "INVALID_QUESTION_COUNT"
    });
  }
  if (nextQuestionCount !== undefined && (nextQuestionCount < 1 || nextQuestionCount > 20)) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Question count must be between 1 and 20", {
      code: "INVALID_QUESTION_COUNT"
    });
  }

  if (Array.isArray(payload.questions) && nextQuestionCount !== undefined && payload.questions.length !== nextQuestionCount) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Selected questions count must match questionCount", {
      code: "ASSESSMENT_QUESTION_COUNT_MISMATCH"
    });
  }

  const assessment = await Assessment.findByIdAndUpdate(assessmentId, payload, { new: true })
    .populate("skill", "name category")
    .populate("questions", "section level questionType");

  const shouldSyncCompletedCredits = payload.creditPoints !== undefined;

  if (shouldSyncCompletedCredits) {
    const nextCredits = Number(payload.creditPoints) || 0;
    const approvedAttempts = await Attempt.find({
      assessment: assessmentId,
      reviewStatus: "approved",
      creditsAwarded: { $gt: 0 }
    }).select("_id student creditsAwarded");

    if (approvedAttempts.length > 0) {
      const attemptUpdates = [];
      const creditUpdates = [];
      const deltaByStudent = new Map();

      approvedAttempts.forEach((attempt) => {
        const previousCredits = Number(attempt.creditsAwarded) || 0;
        const delta = nextCredits - previousCredits;
        if (delta === 0) return;

        attemptUpdates.push({
          updateOne: {
            filter: { _id: attempt._id },
            update: { $set: { creditsAwarded: nextCredits } }
          }
        });

        creditUpdates.push({
          updateMany: {
            filter: { sourceType: "assessment", sourceId: attempt._id },
            update: {
              $set: {
                points: nextCredits,
                remarks: `Assessment credits synced to latest assessment value (${nextCredits})`
              }
            }
          }
        });

        const studentId = String(attempt.student);
        deltaByStudent.set(studentId, (deltaByStudent.get(studentId) || 0) + delta);
      });

      if (attemptUpdates.length > 0) {
        await Attempt.bulkWrite(attemptUpdates);
      }

      if (creditUpdates.length > 0) {
        await Credit.bulkWrite(creditUpdates);
      }

      if (deltaByStudent.size > 0) {
        const studentUpdates = Array.from(deltaByStudent.entries())
          .filter(([, delta]) => delta !== 0)
          .map(([studentId, delta]) => ({
            updateOne: {
              filter: { _id: studentId },
              update: {
                $inc: {
                  totalCredits: delta,
                  assessmentCredits: delta
                }
              }
            }
          }));

        if (studentUpdates.length > 0) {
          await Student.bulkWrite(studentUpdates);
        }
      }
    }
  }

  res.status(StatusCodes.OK).json(successResponse({ message: "Assessment updated", data: assessment }));
});

export const overrideAttempt = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const { score, reviewNote = "" } = req.body;

  const attempt = await Attempt.findById(attemptId).populate("assessment", "passPercentage level title");
  if (!attempt) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Attempt not found", { code: "ATTEMPT_NOT_FOUND" });
  }

  const hasScoreUpdate = score !== undefined;

  if (!hasScoreUpdate && !String(reviewNote).trim()) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "Provide score or review note for override", {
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

  const nextCredits = originalCredits;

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

  const deltaCredits = 0;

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
    concepts: sanitizeText(req.body.concepts),
    notes: sanitizeText(req.body.notes),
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
  if (req.body.concepts !== undefined) updatePayload.concepts = sanitizeText(req.body.concepts);
  if (req.body.notes !== undefined) updatePayload.notes = sanitizeText(req.body.notes);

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
