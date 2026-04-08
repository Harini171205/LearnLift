import { Router } from "express";
import {
  addQuestion,
  createAssessment,
  createSkill,
  deleteQuestion,
  deleteSkill,
  getAssessments,
  getSkills,
  getQuestions,
  getStudentProgress,
  updateAssessment,
  updateQuestion,
  updateSkill
} from "../controllers/facultyController.js";
import { getStudentFullDetails } from "../controllers/studentController.js";
import { authenticate, authorize, ROLES } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  addQuestionSchema,
  createAssessmentSchema,
  createSkillSchema,
  deleteQuestionSchema,
  deleteSkillSchema,
  updateAssessmentSchema,
  updateQuestionSchema,
  updateSkillSchema
} from "../validators/facultyValidators.js";

const router = Router();

router.use(authenticate, authorize(ROLES.FACULTY));

router.post("/questions", validateRequest(addQuestionSchema), addQuestion);
router.get("/questions", getQuestions);
router.patch("/questions/:questionId", validateRequest(updateQuestionSchema), updateQuestion);
router.delete("/questions/:questionId", validateRequest(deleteQuestionSchema), deleteQuestion);
router.post("/create-assessment", validateRequest(createAssessmentSchema), createAssessment);
router.get("/assessments", getAssessments);
router.patch("/assessments/:assessmentId", validateRequest(updateAssessmentSchema), updateAssessment);
router.get("/student-progress", getStudentProgress);
router.get("/students/:studentId/details", getStudentFullDetails);

router.post("/skills", validateRequest(createSkillSchema), createSkill);
router.get("/skills", getSkills);
router.patch("/skills/:skillId", validateRequest(updateSkillSchema), updateSkill);
router.delete("/skills/:skillId", validateRequest(deleteSkillSchema), deleteSkill);

export default router;
