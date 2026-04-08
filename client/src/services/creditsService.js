import api from "./api";

export const creditsService = {
  getPendingSubmissions: () => api.get("/credits/pending-submissions"),
  approveSubmission: (payload) => api.post("/credits/approve-submission", payload),
  rejectSubmission: (payload) => api.post("/credits/reject-submission", payload),
  getAnalytics: () => api.get("/credits/analytics"),
  getFacultyInsights: () => api.get("/credits/faculty-insights"),
  getOpportunities: () => api.get("/credits/opportunities"),
  createOpportunity: (payload) => api.post("/credits/opportunities", payload),
  updateOpportunity: (opportunityId, payload) => api.patch(`/credits/opportunities/${opportunityId}`, payload)
};
