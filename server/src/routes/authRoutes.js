import { Router } from "express";
import { createSession, getMyProfile } from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { createSessionSchema } from "../validators/authValidators.js";

const router = Router();

router.post("/session", validateRequest(createSessionSchema), createSession);
router.get("/me", authenticate, getMyProfile);

export default router;
