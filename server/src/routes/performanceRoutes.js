import { Router } from "express";
import {
  addStudent,
  deleteStudent,
  getBelowAverageStudents,
  getLeaderboard,
  searchStudents,
  sendBelowAverageEmail
} from "../controllers/performanceController.js";
import { authenticate, authorize, ROLES } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate);

router.get("/leaderboard", getLeaderboard);
router.get("/students/below-average", authorize(ROLES.FACULTY, ROLES.CREDITS_TEAM), getBelowAverageStudents);
router.get("/students/search", authorize(ROLES.FACULTY, ROLES.CREDITS_TEAM), searchStudents);
router.post("/students/add", authorize(ROLES.CREDITS_TEAM), addStudent);
router.delete("/students/delete/:id", authorize(ROLES.CREDITS_TEAM), deleteStudent);
router.post("/send-email", authorize(ROLES.FACULTY, ROLES.CREDITS_TEAM), sendBelowAverageEmail);

export default router;
