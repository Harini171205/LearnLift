import { Router } from "express";
import {
  getAvailableOpportunities,
  getAssessments,
  getSkills,
  getStudentDashboard,
  selectSkills,
  simulateProgrammingEvaluation,
  submitAssessment,
  submitCertification,
  submitCompetition,
  submitInternship,
  submitProjectProof
} from "../controllers/studentController.js";
import { authenticate, authorize, ROLES } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  selectSkillSchema,
  submitAssessmentSchema,
  submitCertificationSchema,
  submitCompetitionSchema,
  submitInternshipSchema,
  submitProjectSchema
} from "../validators/studentValidators.js";

const router = Router();

router.use(authenticate, authorize(ROLES.STUDENT));

router.get("/skills", getSkills);
router.post("/select-skill", validateRequest(selectSkillSchema), selectSkills);
router.get("/assessments", getAssessments);
router.get("/opportunities", getAvailableOpportunities);
router.post("/submit-assessment", validateRequest(submitAssessmentSchema), submitAssessment);
router.post("/submit-certification", validateRequest(submitCertificationSchema), submitCertification);
router.post("/submit-internship", validateRequest(submitInternshipSchema), submitInternship);
router.post("/submit-competition", validateRequest(submitCompetitionSchema), submitCompetition);
router.post("/submit-project", validateRequest(submitProjectSchema), submitProjectProof);
router.post("/evaluate-programming", simulateProgrammingEvaluation);
router.get("/dashboard", getStudentDashboard);

export default router;
