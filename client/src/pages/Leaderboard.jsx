import { useMemo } from "react";
import { useApiData } from "../hooks/useApiData";
import DashboardLayout from "../components/layout/DashboardLayout";
import LeaderboardTable from "../components/LeaderboardTable";
import { useAuth } from "../context/AuthContext";
import { performanceService } from "../services/performanceService";

const NAV_ITEMS_BY_ROLE = {
  student: [
    { label: "Dashboard", path: "/student/dashboard" },
    { label: "Leaderboard", path: "/leaderboard" },
    { label: "Skill Learning", path: "/student/skills" },
    { label: "Assessments", path: "/student/assessments" },
    { label: "Submissions", path: "/student/submissions" },
    { label: "History", path: "/student/history" }
  ],
  faculty: [
    { label: "Dashboard", path: "/faculty/dashboard" },
    { label: "Question Bank", path: "/faculty/questions" },
    { label: "Leaderboard", path: "/leaderboard" }
  ],
  credits_team: [
    { label: "Credits Dashboard", path: "/credits/dashboard" },
    { label: "Leaderboard", path: "/leaderboard" }
  ]
};

const Leaderboard = () => {
  const { user } = useAuth();
  const { data, loading, error } = useApiData(() => performanceService.getLeaderboard(), [user?.role]);

  const navItems = useMemo(() => {
    return NAV_ITEMS_BY_ROLE[user?.role] || NAV_ITEMS_BY_ROLE.student;
  }, [user?.role]);

  const rows = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  const averageCredits = useMemo(() => {
    if (rows.length === 0) return "0";
    const total = rows.reduce((sum, row) => sum + (Number(row.totalCredits) || 0), 0);
    return (total / rows.length).toFixed(1);
  }, [rows]);

  return (
    <DashboardLayout title="Leaderboard" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}

      {loading && (
        <div className="progress mb-3" style={{ height: "4px" }}>
          <div className="progress-bar progress-bar-striped progress-bar-animated w-100" />
        </div>
      )}

      {rows.length === 0 && !loading ? (
        <div className="text-center py-5">
          <p className="text-muted fs-5">No leaderboard data available yet.</p>
          <p className="text-muted small">Data will appear once students earn credits.</p>
        </div>
      ) : (
        <>
          <div className="card mb-4" style={{ backgroundColor: "rgba(13, 110, 253, 0.1)", border: "2px solid #0d6efd" }}>
            <div className="card-body text-center py-4">
              <h6 className="text-muted mb-2 fs-6">Average Credits</h6>
              <h2 className="fw-bold text-primary mb-0">{averageCredits}</h2>
            </div>
          </div>
          <div className="card ll-chart-card">
            <div className="card-body">
              <h6 className="card-title fw-bold mb-3">Student Leaderboard</h6>
              <LeaderboardTable rows={rows} />
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};

export default Leaderboard;
