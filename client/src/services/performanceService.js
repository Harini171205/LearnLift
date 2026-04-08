import api from "./api";

export const performanceService = {
  getLeaderboard: () => api.get("/leaderboard"),
  getBelowAverageStudents: () => api.get("/students/below-average"),
  searchStudents: (query) => api.get(`/students/search?q=${encodeURIComponent(query || "")}`),
  addStudent: (payload) => api.post("/students/add", payload),
  deleteStudent: (studentId) => api.delete(`/students/delete/${studentId}`),
  sendEmail: (payload) => api.post("/send-email", payload)
};
