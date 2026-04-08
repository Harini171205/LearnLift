import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Certification } from "../models/Certification.js";
import { CompetitionSubmission } from "../models/CompetitionSubmission.js";
import { Credit } from "../models/Credit.js";
import { Internship } from "../models/Internship.js";
import { Opportunity } from "../models/Opportunity.js";
import { ProjectSubmission } from "../models/ProjectSubmission.js";
import { Question } from "../models/Question.js";
import { Skill } from "../models/Skill.js";
import { Student } from "../models/Student.js";
import { Attempt } from "../models/Attempt.js";
import {
  getAssessmentCredits,
  getCertificationCredits,
  getCompetitionCredits,
  getInternshipCredits
} from "../utils/creditCalculator.js";

const updateStudentCredits = async (studentId, sourceType, sourceId, points, remarks) => {
  if (points <= 0) return;

  await Credit.create({
    student: studentId,
    sourceType,
    sourceId,
    points,
    remarks
  });

  const incrementObj = { totalCredits: points };
  if (sourceType === "assessment") {
    incrementObj.assessmentCredits = points;
  } else if (sourceType === "certification") {
    incrementObj.certificationCredits = points;
  } else if (sourceType === "internship") {
    incrementObj.internshipCredits = points;
  }

  await Student.findByIdAndUpdate(studentId, { $inc: incrementObj });
};

const buildStudentCreditDelta = (sourceType, deltaPoints) => {
  const incrementObj = { totalCredits: deltaPoints };
  if (sourceType === "certification") {
    incrementObj.certificationCredits = deltaPoints;
  } else if (sourceType === "internship") {
    incrementObj.internshipCredits = deltaPoints;
  }
  return incrementObj;
};

const getSubmissionModelByType = (submissionType) => {
  if (submissionType === "certification") return Certification;
  if (submissionType === "internship") return Internship;
  if (submissionType === "competition") return CompetitionSubmission;
  if (submissionType === "project") return ProjectSubmission;
  return null;
};

export const getPendingSubmissions = asyncHandler(async (req, res) => {
  const certifications = await Certification.find({})
    .populate("student", "name email")
    .populate("opportunity", "title providerName level defaultCreditPoints registrationUrl")
    .sort({ createdAt: -1 });
  const internships = await Internship.find({ status: "pending" })
    .populate("student", "name email")
    .populate("opportunity", "title providerName duration defaultCreditPoints registrationUrl");
  const competitions = await CompetitionSubmission.find({ status: "pending" })
    .populate("student", "name email")
    .populate("opportunity", "title providerName defaultCreditPoints registrationUrl");
  const projects = await ProjectSubmission.find({ status: "pending" }).populate("student", "name email");
  const levelCompletions = await Credit.find({ sourceType: "assessment" })
    .populate("student", "name email")
    .sort({ createdAt: -1 })
    .limit(50);
  const assessmentReviews = await Attempt.find({ reviewStatus: "pending" })
    .populate("student", "name email")
    .populate({ path: "assessment", select: "title level assessmentType", populate: { path: "skill", select: "name" } })
    .sort({ createdAt: -1 });

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      certifications,
      internships,
      competitions,
      projects,
      levelCompletions,
      assessmentReviews
    }
  });
});

export const getAssessmentReviews = asyncHandler(async (req, res) => {
  const status = String(req.query.status || "pending").toLowerCase();
  const allowedStatuses = ["pending", "approved", "rejected"];
  const filter = allowedStatuses.includes(status) ? { reviewStatus: status } : {};

  const attempts = await Attempt.find(filter)
    .populate("student", "name email registerNumber")
    .populate({ path: "assessment", select: "title level assessmentType", populate: { path: "skill", select: "name" } })
    .populate("reviewedBy", "name email")
    .sort({ createdAt: -1 });

  const data = attempts.map((attempt) => ({
    id: attempt._id,
    studentId: attempt.student?.registerNumber || attempt.student?._id,
    registerNumber: attempt.student?.registerNumber || "",
    studentName: attempt.student?.name || "Student",
    studentEmail: attempt.student?.email || "",
    assessmentName: attempt.assessment?.title || `${attempt.assessment?.skill?.name || "Assessment"} - L${attempt.levelCompleted}`,
    level: attempt.levelCompleted,
    attemptNumber: attempt.attemptNumber,
    score: attempt.score,
    passed: attempt.passed,
    submissionDate: attempt.createdAt,
    status: attempt.reviewStatus,
    requestedCredits: attempt.requestedCredits || 0,
    approvedCredits: attempt.creditsAwarded || 0,
    videoUrl: attempt.videoUrl || attempt.video_url || "",
    video_url: attempt.videoUrl || attempt.video_url || "",
    feedback: attempt.reviewFeedback || "",
    reviewedBy: attempt.reviewedBy?.name || "",
    reviewedAt: attempt.reviewedAt || null
  }));

  res.status(StatusCodes.OK).json({ success: true, data });
});

export const approveAssessmentReview = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const requestedOverridePoints = Number(req.body?.creditPoints);
  const reviewFeedback = String(req.body?.feedback || "").trim();

  const attempt = await Attempt.findById(attemptId).populate("assessment", "level passPercentage");
  if (!attempt) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Assessment submission not found" });
  }

  if (attempt.reviewStatus !== "pending") {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "This assessment is already reviewed" });
  }

  const alreadyApprovedWithCredits = await Attempt.exists({
    _id: { $ne: attempt._id },
    student: attempt.student,
    assessment: attempt.assessment,
    reviewStatus: "approved",
    creditsAwarded: { $gt: 0 }
  });

  const isEligibleForCredits = attempt.attemptNumber <= 3 && attempt.passed && !alreadyApprovedWithCredits;
  const autoCredits = getAssessmentCredits(attempt.levelCompleted, isEligibleForCredits);
  const approvedCredits = isEligibleForCredits
    ? (Number.isFinite(requestedOverridePoints) && requestedOverridePoints >= 0 ? Math.round(requestedOverridePoints) : autoCredits)
    : 0;

  attempt.reviewStatus = "approved";
  attempt.creditsAwarded = approvedCredits;
  attempt.reviewedBy = req.user.id;
  attempt.reviewedAt = new Date();
  attempt.reviewFeedback = reviewFeedback;
  await attempt.save();

  if (approvedCredits > 0) {
    await Credit.create({
      student: attempt.student,
      sourceType: "assessment",
      sourceId: attempt._id,
      points: approvedCredits,
      remarks: `Assessment approved by Credits Team${reviewFeedback ? `: ${reviewFeedback}` : ""}`
    });

    await Student.findByIdAndUpdate(attempt.student, {
      $inc: {
        totalCredits: approvedCredits,
        assessmentCredits: approvedCredits
      }
    });
  }

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      id: attempt._id,
      status: attempt.reviewStatus,
      approvedCredits: attempt.creditsAwarded,
      feedback: attempt.reviewFeedback
    }
  });
});

export const rejectAssessmentReview = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const feedback = String(req.body?.feedback || "").trim();

  const attempt = await Attempt.findById(attemptId);
  if (!attempt) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Assessment submission not found" });
  }

  if (attempt.reviewStatus !== "pending") {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "This assessment is already reviewed" });
  }

  attempt.reviewStatus = "rejected";
  attempt.creditsAwarded = 0;
  attempt.reviewedBy = req.user.id;
  attempt.reviewedAt = new Date();
  attempt.reviewFeedback = feedback || "Rejected after review";
  await attempt.save();

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      id: attempt._id,
      status: attempt.reviewStatus,
      approvedCredits: 0,
      feedback: attempt.reviewFeedback
    }
  });
});

export const overrideAssessmentAttempt = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  const { score, reviewNote = "" } = req.body;

  const attempt = await Attempt.findById(attemptId).populate("assessment", "passPercentage level title");
  if (!attempt) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Attempt not found" });
  }

  const hasScoreUpdate = score !== undefined;
  if (!hasScoreUpdate && !String(reviewNote).trim()) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      success: false,
      message: "Provide score or review note for override"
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

  const overrideEvent = {
    overriddenBy: req.user.id,
    overriddenAt: new Date(),
    reviewNote: String(reviewNote || "").trim(),
    previousScore: originalScore,
    newScore: Number(attempt.score) || 0,
    previousCredits: originalCredits,
    newCredits: originalCredits
  };

  const previousHistory = Array.isArray(attempt.metadata?.overrideHistory)
    ? attempt.metadata.overrideHistory
    : [];

  attempt.metadata = {
    ...(attempt.metadata || {}),
    override: overrideEvent,
    overrideHistory: [...previousHistory, overrideEvent]
  };

  await attempt.save();

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      attempt,
      originalScore,
      originalCredits
    },
    message: "Attempt override applied"
  });
});

export const getOpportunities = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.type) {
    filter.type = req.query.type;
  }

  const opportunities = await Opportunity.find(filter).sort({ type: 1, createdAt: -1 });
  res.status(StatusCodes.OK).json({ success: true, data: opportunities });
});

export const createOpportunity = asyncHandler(async (req, res) => {
  const opportunity = await Opportunity.create({
    ...req.body,
    expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
    createdBy: req.user.id
  });

  res.status(StatusCodes.CREATED).json({ success: true, data: opportunity });
});

export const updateOpportunity = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : req.body.expiresAt === null ? null : undefined
  };
  const opportunity = await Opportunity.findByIdAndUpdate(req.params.opportunityId, payload, { new: true });

  if (!opportunity) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Opportunity not found" });
  }

  res.status(StatusCodes.OK).json({ success: true, data: opportunity });
});

export const approveSubmission = asyncHandler(async (req, res) => {
  const { submissionType, submissionId, creditPoints } = req.body;
  let submission;

  if (submissionType === "assessment") {
    req.params.attemptId = submissionId;
    req.body.creditPoints = creditPoints;
    return approveAssessmentReview(req, res);
  }

  if (submissionType === "certification") {
    submission = await Certification.findById(submissionId);
    if (!submission) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Certification not found" });
    }
    const points = Number(creditPoints) || getCertificationCredits(submission.level);
    submission.status = "approved";
    submission.creditsAssigned = points;
    submission.reviewedBy = req.user.id;
    await submission.save();

    await updateStudentCredits(submission.student, "certification", submission._id, points, "Certification approved");
  }

  if (submissionType === "internship") {
    submission = await Internship.findById(submissionId);
    if (!submission) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Internship not found" });
    }
    const points = Number(creditPoints) || getInternshipCredits();
    submission.status = "approved";
    submission.creditsAssigned = points;
    submission.reviewedBy = req.user.id;
    await submission.save();

    await updateStudentCredits(submission.student, "internship", submission._id, points, "Internship approved");
  }

  if (submissionType === "competition") {
    submission = await CompetitionSubmission.findById(submissionId).populate("opportunity", "defaultCreditPoints");
    if (!submission) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Competition submission not found" });
    }
    const points = getCompetitionCredits(Number(creditPoints) || submission.opportunity?.defaultCreditPoints || 0);
    submission.status = "approved";
    submission.creditsAssigned = points;
    submission.reviewedBy = req.user.id;
    await submission.save();

    await updateStudentCredits(submission.student, "competition", submission._id, points, "Competition approved");
  }

  if (submissionType === "project") {
    submission = await ProjectSubmission.findById(submissionId);
    if (!submission) {
      return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Project submission not found" });
    }
    const points = Number(creditPoints) || 50;
    submission.status = "approved";
    submission.creditsAssigned = points;
    submission.reviewedBy = req.user.id;
    await submission.save();

    await updateStudentCredits(submission.student, "project", submission._id, points, "Project submission approved");
  }

  if (!submission) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Invalid submissionType" });
  }

  res.status(StatusCodes.OK).json({ success: true, data: submission });
});

export const rejectSubmission = asyncHandler(async (req, res) => {
  const { submissionType, submissionId, reviewNotes = "Rejected" } = req.body;
  let submission;

  if (submissionType === "assessment") {
    req.params.attemptId = submissionId;
    req.body.feedback = reviewNotes;
    return rejectAssessmentReview(req, res);
  }

  if (submissionType === "certification") {
    submission = await Certification.findById(submissionId);
  }
  if (submissionType === "internship") {
    submission = await Internship.findById(submissionId);
  }
  if (submissionType === "competition") {
    submission = await CompetitionSubmission.findById(submissionId);
  }
  if (submissionType === "project") {
    submission = await ProjectSubmission.findById(submissionId);
  }

  if (!submission) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Submission not found" });
  }

  submission.status = "rejected";
  submission.reviewNotes = reviewNotes;
  submission.reviewedBy = req.user.id;
  await submission.save();

  res.status(StatusCodes.OK).json({ success: true, data: submission });
});

export const updateSubmissionCreditPoints = asyncHandler(async (req, res) => {
  const { submissionType, submissionId } = req.params;
  const nextPoints = Math.max(0, Math.round(Number(req.body?.creditPoints) || 0));
  const note = String(req.body?.reviewNotes || "").trim();

  const SubmissionModel = getSubmissionModelByType(submissionType);
  if (!SubmissionModel) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Invalid submissionType" });
  }

  const submission = await SubmissionModel.findById(submissionId);
  if (!submission) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Submission not found" });
  }

  const previousPoints = Number(submission.creditsAssigned) || 0;
  submission.creditsAssigned = nextPoints;
  if (note) {
    submission.reviewNotes = note;
  }
  submission.reviewedBy = req.user.id;
  await submission.save();

  if (submission.status === "approved") {
    const delta = nextPoints - previousPoints;
    if (delta !== 0) {
      const sourceType = submissionType;
      const incrementObj = buildStudentCreditDelta(sourceType, delta);

      await Student.findByIdAndUpdate(submission.student, { $inc: incrementObj });

      const latestCredit = await Credit.findOne({
        student: submission.student,
        sourceType,
        sourceId: submission._id
      }).sort({ createdAt: -1 });

      if (latestCredit) {
        latestCredit.points = nextPoints;
        latestCredit.remarks = `Credit points updated by Credits Team${note ? `: ${note}` : ""}`;
        await latestCredit.save();
      } else if (nextPoints > 0) {
        await Credit.create({
          student: submission.student,
          sourceType,
          sourceId: submission._id,
          points: nextPoints,
          remarks: `Credit points added by Credits Team${note ? `: ${note}` : ""}`
        });
      }
    }
  }

  res.status(StatusCodes.OK).json({
    success: true,
    data: submission,
    message: "Credit points updated successfully"
  });
});

export const getCreditsAnalytics = asyncHandler(async (req, res) => {
  const credits = await Credit.find().populate("student", "name email").sort({ createdAt: -1 }).limit(500);
  res.status(StatusCodes.OK).json({ success: true, data: credits });
});

export const getFacultyInsights = asyncHandler(async (req, res) => {
  const faculties = await Student.find({ role: "faculty" }).select("name email");
  const facultyIds = faculties.map((faculty) => faculty._id);

  const [questionStats, skillStats] = await Promise.all([
    Question.aggregate([
      { $match: { createdBy: { $in: facultyIds } } },
      { $group: { _id: "$createdBy", questionsAdded: { $sum: 1 }, latestQuestionAt: { $max: "$createdAt" } } }
    ]),
    Skill.aggregate([
      { $match: { createdBy: { $in: facultyIds } } },
      { $group: { _id: "$createdBy", skillsAdded: { $sum: 1 }, latestSkillAt: { $max: "$createdAt" } } }
    ])
  ]);

  const questionMap = new Map(questionStats.map((item) => [String(item._id), item]));
  const skillMap = new Map(skillStats.map((item) => [String(item._id), item]));

  const data = faculties
    .map((faculty) => {
      const facultyId = String(faculty._id);
      const questionInfo = questionMap.get(facultyId);
      const skillInfo = skillMap.get(facultyId);

      return {
        facultyId,
        name: faculty.name,
        email: faculty.email,
        questionsAdded: Number(questionInfo?.questionsAdded || 0),
        skillsAdded: Number(skillInfo?.skillsAdded || 0),
        latestQuestionAt: questionInfo?.latestQuestionAt || null,
        latestSkillAt: skillInfo?.latestSkillAt || null
      };
    })
    .sort((a, b) => (b.questionsAdded + b.skillsAdded) - (a.questionsAdded + a.skillsAdded));

  res.status(StatusCodes.OK).json({ success: true, data });
});

export const getNewStudentLogins = asyncHandler(async (req, res) => {
  const { hoursAgo = 24 } = req.query;
  const hours = Number(hoursAgo) || 24;
  const cutoffTime = new Date(Date.now() - hours * 60 * 60 * 1000);

  const newLogins = await Student.find({
    role: "student",
    isNewUser: true,
    lastLoginAt: { $gte: cutoffTime }
  })
    .select("name email registerNumber department year cgpa attendance lastLoginAt createdAt")
    .sort({ lastLoginAt: -1 })
    .lean();

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      newLogins,
      timeRangeHours: hours,
      count: newLogins.length
    }
  });
});

export const getStudentCreditsBreakdown = asyncHandler(async (req, res) => {
  const students = await Student.find({ role: "student" })
    .select(
      "name email registerNumber department year cgpa attendance lastLoginAt createdAt totalCredits assessmentCredits certificationCredits internshipCredits"
    )
    .sort({ totalCredits: -1, name: 1 })
    .lean();

  const data = students.map((student) => ({
    id: student._id,
    name: student.name,
    email: student.email,
    registerNumber: student.registerNumber || "",
    department: student.department,
    year: student.year,
    cgpa: student.cgpa,
    attendance: student.attendance,
    lastLoginAt: student.lastLoginAt,
    createdAt: student.createdAt,
    totalCredits: student.totalCredits || 0,
    credits: {
      assessmentCredits: student.assessmentCredits || 0,
      certificationCredits: student.certificationCredits || 0,
      internshipCredits: student.internshipCredits || 0,
      totalCredits: student.totalCredits || 0
    }
  }));

  res.status(StatusCodes.OK).json({ success: true, data });
});

export const updateStudentAcademicInfo = asyncHandler(async (req, res) => {
  const { cgpa, attendance, department, year, registerNumber } = req.body;

  const updatePayload = {};
  if (typeof cgpa === "number" && cgpa >= 0 && cgpa <= 10) {
    updatePayload.cgpa = cgpa;
  }
  if (typeof attendance === "number" && attendance >= 0 && attendance <= 100) {
    updatePayload.attendance = attendance;
  }
  if (department && typeof department === "string" && department.trim()) {
    updatePayload.department = department.trim();
  }
  if (typeof year === "number" && year > 0 && year <= 4) {
    updatePayload.year = year;
  }

  if (typeof registerNumber === "string") {
    const normalizedRegisterNumber = registerNumber.trim().toUpperCase();
    if (normalizedRegisterNumber) {
      const existing = await Student.findOne({
        _id: { $ne: req.params.studentId },
        registerNumber: normalizedRegisterNumber
      }).select("_id");

      if (existing) {
        return res.status(StatusCodes.CONFLICT).json({
          success: false,
          message: "Register number already exists"
        });
      }
      updatePayload.registerNumber = normalizedRegisterNumber;
    }
  }

  const student = await Student.findByIdAndUpdate(req.params.studentId, updatePayload, { new: true }).select(
    "name email registerNumber department year cgpa attendance"
  );

  if (!student) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Student not found" });
  }

  res.status(StatusCodes.OK).json({ success: true, data: student });
});
