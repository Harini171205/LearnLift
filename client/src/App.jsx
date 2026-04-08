import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import AssessmentPage from "./pages/AssessmentPage";
import CreditsTeamDashboard from "./pages/CreditsTeamDashboard";
import FacultyDashboard from "./pages/FacultyDashboard";
import HomePage from "./pages/HomePage";
import Leaderboard from "./pages/Leaderboard";
import LoginPage from "./pages/LoginPage";
import QuestionManagementPage from "./pages/QuestionManagementPage";
import SkillContentPage from "./pages/SkillContentPage";
import SkillLearningPage from "./pages/SkillLearningPage";
import StudentHistoryPage from "./pages/StudentHistoryPage";
import StudentSubmissionsPage from "./pages/StudentSubmissionsPage";
import StudentDashboard from "./pages/StudentDashboard";
import StudentProfilePage from "./pages/StudentProfilePage";
import { ROLES } from "./utils/roles";

const App = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
        <Route path="/login/:role" element={<LoginPage />} />

        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <StudentProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/skills"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <SkillLearningPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/skills/:skillId"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <SkillContentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/assessments"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <AssessmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/history"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <StudentHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/submissions"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <StudentSubmissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/certifications"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <Navigate to="/student/submissions" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/internships"
          element={
            <ProtectedRoute role={ROLES.STUDENT}>
              <Navigate to="/student/submissions" replace />
            </ProtectedRoute>
          }
        />

        <Route
          path="/faculty/dashboard"
          element={
            <ProtectedRoute role={ROLES.FACULTY}>
              <FacultyDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/faculty/questions"
          element={
            <ProtectedRoute role={ROLES.FACULTY}>
              <QuestionManagementPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/credits/dashboard"
          element={
            <ProtectedRoute role={ROLES.CREDITS_TEAM}>
              <CreditsTeamDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            user ? <Navigate to={`/${user.role.split("_")[0]}/dashboard`} replace /> : <Navigate to="/" replace />
          }
        />
      </Routes>
  );
};

export default App;
