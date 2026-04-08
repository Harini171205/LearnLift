import api from "./api";

export const creditsService = {
  getPendingSubmissions: () => api.get("/credits/pending-submissions"),
  getAssessmentReviews: (status = "pending") => api.get(`/credits/assessment-reviews?status=${status}`),
  approveAssessmentReview: (attemptId, payload) => api.patch(`/credits/assessment-reviews/${attemptId}/approve`, payload),
  rejectAssessmentReview: (attemptId, payload) => api.patch(`/credits/assessment-reviews/${attemptId}/reject`, payload),
  overrideAssessmentAttempt: (attemptId, payload) => api.patch(`/credits/assessment-reviews/${attemptId}/override`, payload),
  approveSubmission: (payload) => api.post("/credits/approve-submission", payload),
  rejectSubmission: (payload) => api.post("/credits/reject-submission", payload),
  updateSubmissionCreditPoints: (submissionType, submissionId, payload) => api.patch(`/credits/submissions/${submissionType}/${submissionId}/credits`, payload),
  getAnalytics: () => api.get("/credits/analytics"),
  getFacultyInsights: () => api.get("/credits/faculty-insights"),
  getNewStudentLogins: (hoursAgo = 24) => api.get(`/credits/new-logins?hoursAgo=${hoursAgo}`),
  getStudentCreditsBreakdown: () => api.get("/credits/credits-breakdown"),
  updateStudentAcademicInfo: (studentId, payload) => api.patch(`/credits/students/${studentId}/academic-info`, payload),
  getStudentFullDetails: (studentId) => api.get(`/credits/students/${studentId}/details`),
  getOpportunities: () => api.get("/credits/opportunities"),
  createOpportunity: (payload) => api.post("/credits/opportunities", payload),
  updateOpportunity: (opportunityId, payload) => api.patch(`/credits/opportunities/${opportunityId}`, payload)
};
