import api from "./api";

export const facultyService = {
  addQuestion: (payload) => api.post("/faculty/questions", payload),
  getQuestions: (query = "") => api.get(`/faculty/questions${query ? `?${query}` : ""}`),
  updateQuestion: (questionId, payload) => api.patch(`/faculty/questions/${questionId}`, payload),
  deleteQuestion: (questionId) => api.delete(`/faculty/questions/${questionId}`),
  createAssessment: (payload) => api.post("/faculty/create-assessment", payload),
  getStudentProgress: () => api.get("/faculty/student-progress"),
  overrideAttempt: (attemptId, payload) => api.patch(`/faculty/attempts/${attemptId}/override`, payload),
  getSkills: () => api.get("/faculty/skills"),
  createSkill: (payload) => api.post("/faculty/skills", payload),
  updateSkill: (skillId, payload) => api.patch(`/faculty/skills/${skillId}`, payload),
  deleteSkill: (skillId) => api.delete(`/faculty/skills/${skillId}`)
};
