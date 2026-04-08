import { Router } from "express";
import {
  approveSubmission,
  createOpportunity,
  getFacultyInsights,
  getCreditsAnalytics,
  getOpportunities,
  getPendingSubmissions,
  rejectSubmission,
  updateOpportunity
} from "../controllers/creditsController.js";
import { authenticate, authorize, ROLES } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  opportunitySchema,
  reviewSubmissionSchema,
  updateOpportunitySchema
} from "../validators/creditsValidators.js";

const router = Router();

router.use(authenticate, authorize(ROLES.CREDITS_TEAM));

router.get("/pending-submissions", getPendingSubmissions);
router.post("/approve-submission", validateRequest(reviewSubmissionSchema), approveSubmission);
router.post("/reject-submission", validateRequest(reviewSubmissionSchema), rejectSubmission);
router.get("/analytics", getCreditsAnalytics);
router.get("/faculty-insights", getFacultyInsights);
router.get("/opportunities", getOpportunities);
router.post("/opportunities", validateRequest(opportunitySchema), createOpportunity);
router.patch("/opportunities/:opportunityId", validateRequest(updateOpportunitySchema), updateOpportunity);

export default router;
