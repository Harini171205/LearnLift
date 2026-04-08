import { Router } from "express";
import authRoutes from "./authRoutes.js";
import creditsRoutes from "./creditsRoutes.js";
import facultyRoutes from "./facultyRoutes.js";
import performanceRoutes from "./performanceRoutes.js";
import studentRoutes from "./studentRoutes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/student", studentRoutes);
router.use("/faculty", facultyRoutes);
router.use("/credits", creditsRoutes);
router.use("/", performanceRoutes);

export default router;
