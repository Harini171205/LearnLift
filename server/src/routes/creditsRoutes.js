import { Router } from "express";
import {
  approveAssessmentReview,
  approveSubmission,
  createOpportunity,
  getAssessmentReviews,
  getFacultyInsights,
  getCreditsAnalytics,
  getNewStudentLogins,
  getOpportunities,
  getPendingSubmissions,
  getStudentCreditsBreakdown,
  overrideAssessmentAttempt,
  rejectAssessmentReview,
  rejectSubmission,
  updateSubmissionCreditPoints,
  updateOpportunity,
  updateStudentAcademicInfo
} from "../controllers/creditsController.js";
import { getStudentFullDetails } from "../controllers/studentController.js";
import { authenticate, authorize, ROLES } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import {
  approveAssessmentReviewSchema,
  overrideAssessmentAttemptSchema,
  opportunitySchema,
  rejectAssessmentReviewSchema,
  reviewSubmissionSchema,
  updateSubmissionCreditPointsSchema,
  updateOpportunitySchema
} from "../validators/creditsValidators.js";

const router = Router();

router.use(authenticate, authorize(ROLES.CREDITS_TEAM));

router.get("/pending-submissions", getPendingSubmissions);
router.get("/assessment-reviews", getAssessmentReviews);
router.patch("/assessment-reviews/:attemptId/approve", validateRequest(approveAssessmentReviewSchema), approveAssessmentReview);
router.patch("/assessment-reviews/:attemptId/reject", validateRequest(rejectAssessmentReviewSchema), rejectAssessmentReview);
router.patch("/assessment-reviews/:attemptId/override", validateRequest(overrideAssessmentAttemptSchema), overrideAssessmentAttempt);
router.get("/students/:studentId/details", getStudentFullDetails);
router.post("/approve-submission", validateRequest(reviewSubmissionSchema), approveSubmission);
router.post("/reject-submission", validateRequest(reviewSubmissionSchema), rejectSubmission);
router.patch("/submissions/:submissionType/:submissionId/credits", validateRequest(updateSubmissionCreditPointsSchema), updateSubmissionCreditPoints);
router.get("/analytics", getCreditsAnalytics);
router.get("/faculty-insights", getFacultyInsights);
router.get("/new-logins", getNewStudentLogins);
router.get("/credits-breakdown", getStudentCreditsBreakdown);
router.patch("/students/:studentId/academic-info", updateStudentAcademicInfo);
router.get("/opportunities", getOpportunities);
router.post("/opportunities", validateRequest(opportunitySchema), createOpportunity);
router.patch("/opportunities/:opportunityId", validateRequest(updateOpportunitySchema), updateOpportunity);

export default router;
