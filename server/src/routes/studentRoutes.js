import { Router } from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import {
  getAvailableOpportunities,
  getAssessments,
  getSkillContent,
  getSkills,
  getStudentDashboard,
  getStudentFullDetails,
  runProgrammingCode,
  selectSkills,
  analyzeProctoringSample,
  simulateProgrammingEvaluation,
  submitAssessment,
  submitCertification,
  submitCompetition,
  submitInternship,
  submitProgrammingCode,
  submitProjectProof,
  uploadAssessmentVideo
} from "../controllers/studentController.js";
import { authenticate, authorize, ROLES } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  selectSkillSchema,
  analyzeProctoringSampleSchema,
  runProgrammingCodeSchema,
  submitProgrammingCodeSchema,
  submitAssessmentSchema,
  submitCertificationSchema,
  submitCompetitionSchema,
  submitInternshipSchema,
  submitProjectSchema
} from "../validators/studentValidators.js";

const router = Router();
const uploadDir = path.join(process.cwd(), "uploads", "assessment-videos");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || ".webm") || ".webm";
      cb(null, `assessment-${req.user?.id || "student"}-${Date.now()}${ext}`);
    }
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (String(file.mimetype || "").startsWith("video/")) {
      cb(null, true);
      return;
    }
    cb(new Error("Only video files are allowed"));
  }
});

router.use(authenticate, authorize(ROLES.STUDENT));

router.get("/skills", getSkills);
router.get("/skills/:skillId", getSkillContent);
router.post("/select-skill", validateRequest(selectSkillSchema), selectSkills);
router.get("/assessments", getAssessments);
router.get("/opportunities", getAvailableOpportunities);
router.post("/upload-assessment-video", upload.single("video"), uploadAssessmentVideo);
router.post("/proctoring/analyze", validateRequest(analyzeProctoringSampleSchema), analyzeProctoringSample);
router.post("/submit-assessment", validateRequest(submitAssessmentSchema), submitAssessment);
router.post("/submit-certification", validateRequest(submitCertificationSchema), submitCertification);
router.post("/submit-internship", validateRequest(submitInternshipSchema), submitInternship);
router.post("/submit-competition", validateRequest(submitCompetitionSchema), submitCompetition);
router.post("/submit-project", validateRequest(submitProjectSchema), submitProjectProof);
router.post("/evaluate-programming", simulateProgrammingEvaluation);
router.post("/programming/run", validateRequest(runProgrammingCodeSchema), runProgrammingCode);
router.post("/programming/submit", validateRequest(submitProgrammingCodeSchema), submitProgrammingCode);
router.get("/dashboard", getStudentDashboard);
router.get("/profile/:studentId", getStudentFullDetails);

export default router;
