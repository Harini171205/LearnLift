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
import {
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

  await Student.findByIdAndUpdate(studentId, { $inc: { totalCredits: points } });
};

export const getPendingSubmissions = asyncHandler(async (req, res) => {
  const certifications = await Certification.find({ status: "pending" })
    .populate("student", "name email")
    .populate("opportunity", "title providerName level defaultCreditPoints registrationUrl");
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

  res.status(StatusCodes.OK).json({
    success: true,
    data: {
      certifications,
      internships,
      competitions,
      projects,
      levelCompletions
    }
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
