import api from "./api";

export const studentService = {
  getSkills: () => api.get("/student/skills"),
  selectSkills: (payload) => api.post("/student/select-skill", payload),
  getAssessments: (skillId) =>
    api.get(`/student/assessments${skillId ? `?skillId=${skillId}` : ""}`),
  getOpportunities: (type) =>
    api.get(`/student/opportunities${type ? `?type=${type}` : ""}`),
  submitAssessment: (payload) => api.post("/student/submit-assessment", payload),
  submitCertification: (payload) => api.post("/student/submit-certification", payload),
  submitInternship: (payload) => api.post("/student/submit-internship", payload),
  submitCompetition: (payload) => api.post("/student/submit-competition", payload),
  submitProject: (payload) => api.post("/student/submit-project", payload),
  getDashboard: () => api.get("/student/dashboard")
};
