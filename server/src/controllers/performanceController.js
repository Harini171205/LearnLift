import { StatusCodes } from "http-status-codes";
import { asyncHandler } from "../middlewares/asyncHandler.js";
import { Attempt } from "../models/Attempt.js";
import { Certification } from "../models/Certification.js";
import { CompetitionSubmission } from "../models/CompetitionSubmission.js";
import { Credit } from "../models/Credit.js";
import { Internship } from "../models/Internship.js";
import { ProjectSubmission } from "../models/ProjectSubmission.js";
import { Student } from "../models/Student.js";
import { sendMail } from "../utils/email.js";

const normalizeRegisterNumber = (value) => String(value || "").trim().toUpperCase();

const buildAverageScoreMap = async () => {
  const stats = await Attempt.aggregate([
    {
      $group: {
        _id: "$student",
        averageScore: { $avg: "$score" },
        attemptsCount: { $sum: 1 }
      }
    }
  ]);

  return new Map(
    stats.map((entry) => [
      String(entry._id),
      {
        averageScore: Number(entry.averageScore || 0),
        attemptsCount: Number(entry.attemptsCount || 0)
      }
    ])
  );
};

const calculateOverallAverage = async () => {
  const result = await Attempt.aggregate([
    {
      $group: {
        _id: null,
        overallAverageScore: { $avg: "$score" }
      }
    }
  ]);

  return Number(result?.[0]?.overallAverageScore || 0);
};

const formatAverage = (value) => Number((Number(value || 0)).toFixed(2));

export const getLeaderboard = asyncHandler(async (req, res) => {
  const [students, averageScoreMap, overallAverageScore] = await Promise.all([
    Student.find({ role: "student" })
      .select("name email department totalCredits registerNumber")
      .sort({ totalCredits: -1, name: 1 })
      .lean(),
    buildAverageScoreMap(),
    calculateOverallAverage()
  ]);

  const data = students
    .map((student) => {
      const avgInfo = averageScoreMap.get(String(student._id)) || { averageScore: 0, attemptsCount: 0 };
      return {
        id: student._id,
        name: student.name,
        email: student.email,
        registerNumber: student.registerNumber || "",
        department: student.department || "N/A",
        totalCredits: Number(student.totalCredits || 0),
        averageScore: formatAverage(avgInfo.averageScore),
        attemptsCount: avgInfo.attemptsCount,
        isBelowAverage: avgInfo.attemptsCount > 0 && avgInfo.averageScore < overallAverageScore
      };
    })
    .sort((a, b) => b.totalCredits - a.totalCredits)
    .map((student, index) => ({
      ...student,
      rank: index + 1
    }));

  res.status(StatusCodes.OK).json({
    success: true,
    data,
    meta: {
      overallAverageScore: formatAverage(overallAverageScore)
    }
  });
});

export const getBelowAverageStudents = asyncHandler(async (req, res) => {
  const [students, averageScoreMap, overallAverageScore] = await Promise.all([
    Student.find({ role: "student" })
      .select("name email department totalCredits registerNumber cgpa attendance")
      .lean(),
    buildAverageScoreMap(),
    calculateOverallAverage()
  ]);

  const data = students
    .map((student) => {
      const avgInfo = averageScoreMap.get(String(student._id)) || { averageScore: 0, attemptsCount: 0 };
      return {
        id: student._id,
        name: student.name,
        email: student.email,
        registerNumber: student.registerNumber || "",
        department: student.department || "N/A",
        cgpa: Number(student.cgpa || 0),
        attendance: Number(student.attendance || 0),
        totalCredits: Number(student.totalCredits || 0),
        averageScore: formatAverage(avgInfo.averageScore),
        attemptsCount: avgInfo.attemptsCount,
        hasAttempts: avgInfo.attemptsCount > 0
      };
    })
    .filter((student) => overallAverageScore > 0 && student.averageScore < overallAverageScore)
    .sort((a, b) => a.averageScore - b.averageScore);

  res.status(StatusCodes.OK).json({
    success: true,
    data,
    meta: {
      overallAverageScore: formatAverage(overallAverageScore)
    }
  });
});

export const searchStudents = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) {
    return res.status(StatusCodes.OK).json({ success: true, data: [] });
  }

  const [students, averageScoreMap] = await Promise.all([
    Student.find({
      role: "student",
      $or: [
        { name: { $regex: q, $options: "i" } },
        { registerNumber: { $regex: q, $options: "i" } }
      ]
    })
      .select("name email department registerNumber totalCredits cgpa attendance")
      .limit(25)
      .lean(),
    buildAverageScoreMap()
  ]);

  const data = students.map((student) => {
    const avgInfo = averageScoreMap.get(String(student._id)) || { averageScore: 0, attemptsCount: 0 };
    return {
      id: student._id,
      name: student.name,
      email: student.email,
      registerNumber: student.registerNumber || "",
      department: student.department || "N/A",
      cgpa: Number(student.cgpa || 0),
      attendance: Number(student.attendance || 0),
      totalCredits: Number(student.totalCredits || 0),
      averageScore: formatAverage(avgInfo.averageScore)
    };
  });

  res.status(StatusCodes.OK).json({ success: true, data });
});

export const addStudent = asyncHandler(async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const registerNumber = normalizeRegisterNumber(req.body?.registerNumber);
  const department = String(req.body?.department || "").trim();
  const cgpa = Number(req.body?.cgpa);
  const attendance = Number(req.body?.attendance);

  if (!name || !email || !registerNumber || !department) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      success: false,
      message: "name, email, registerNumber and department are required"
    });
  }

  if (!Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "cgpa must be between 0 and 10" });
  }

  if (!Number.isFinite(attendance) || attendance < 0 || attendance > 100) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "attendance must be between 0 and 100" });
  }

  const existing = await Student.findOne({
    $or: [{ email }, { registerNumber }]
  }).select("email registerNumber");

  if (existing) {
    return res.status(StatusCodes.CONFLICT).json({
      success: false,
      message: "Student with same email or register number already exists"
    });
  }

  const student = await Student.create({
    name,
    email,
    registerNumber,
    department,
    cgpa,
    attendance,
    role: "student",
    loginProvider: "email",
    isNewUser: false,
    lastLoginAt: null
  });

  res.status(StatusCodes.CREATED).json({ success: true, data: student });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const student = await Student.findOne({ _id: id, role: "student" });
  if (!student) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Student not found" });
  }

  await Promise.all([
    Attempt.deleteMany({ student: id }),
    Credit.deleteMany({ student: id }),
    Certification.deleteMany({ student: id }),
    Internship.deleteMany({ student: id }),
    CompetitionSubmission.deleteMany({ student: id }),
    ProjectSubmission.deleteMany({ student: id }),
    Student.deleteOne({ _id: id })
  ]);

  res.status(StatusCodes.OK).json({ success: true, message: "Student deleted" });
});

export const sendBelowAverageEmail = asyncHandler(async (req, res) => {
  const { studentId, subject, body } = req.body || {};

  if (!studentId) {
    return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "studentId is required" });
  }

  const student = await Student.findOne({ _id: studentId, role: "student" }).select("name email");
  if (!student) {
    return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Student not found" });
  }

  const finalSubject =
    String(subject || "").trim() ||
    "Performance Alert: You are currently below average in assessments";

  const finalBody =
    String(body || "").trim() ||
    `Hi ${student.name},\n\nOur records show that your current assessment average is below the class average. Please review your recent attempts, focus on weak topics, and reach out to faculty for support.\n\nKeep learning and improving.\n\nRegards,\nLearnLift Team`;

  await sendMail({ to: student.email, subject: finalSubject, text: finalBody });

  res.status(StatusCodes.OK).json({ success: true, message: "Notification email sent" });
});
