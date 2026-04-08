import api from "./api";

export const facultyService = {
  addQuestion: (payload) => api.post("/faculty/questions", payload),
  getQuestions: (query = "") => api.get(`/faculty/questions${query ? `?${query}` : ""}`),
  updateQuestion: (questionId, payload) => api.patch(`/faculty/questions/${questionId}`, payload),
  deleteQuestion: (questionId) => api.delete(`/faculty/questions/${questionId}`),
  createAssessment: (payload) => api.post("/faculty/create-assessment", payload),
  getAssessments: () => api.get("/faculty/assessments"),
  updateAssessment: (assessmentId, payload) => api.patch(`/faculty/assessments/${assessmentId}`, payload),
  getStudentProgress: () => api.get("/faculty/student-progress"),
  getStudentFullDetails: (studentId) => api.get(`/faculty/students/${studentId}/details`),
  getBelowAverageStudents: async () => {
    const response = await api.get("/students/below-average");
    return { data: response };
  },
  searchStudents: (query) => api.get(`/students/search?q=${encodeURIComponent(query || "")}`),
  notifyStudent: (payload) => api.post("/send-email", payload),
  getSkills: () => api.get("/faculty/skills"),
  createSkill: (payload) => api.post("/faculty/skills", payload),
  updateSkill: (skillId, payload) => api.patch(`/faculty/skills/${skillId}`, payload),
  deleteSkill: (skillId) => api.delete(`/faculty/skills/${skillId}`)
};
