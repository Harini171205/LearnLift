import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import StatCard from "../components/common/StatCard";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useApiData } from "../hooks/useApiData";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard",      path: "/student/dashboard" },
  { label: "Leaderboard",    path: "/leaderboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments",    path: "/student/assessments" },
  { label: "Submissions",    path: "/student/submissions" },
  { label: "History",        path: "/student/history" }
];

const StudentDashboard = () => {
  const { user } = useAuth();
  const { data, loading, error } = useApiData(() => studentService.getDashboard(), [user?.email]);

  const attempts  = data?.attempts || [];
  const levelData = data?.levelProgress || [];

  return (
    <DashboardLayout title="Student Dashboard" navItems={navItems}>
      {/* Welcome */}
      <div className="mb-4">
        <h5 className="fw-bold mb-0">Good day, {user?.name?.split(" ")[0] || "Student"} 👋</h5>
        <small className="text-muted">{user?.email}</small>
      </div>

      {/* Error / Loading */}
      {error && <div className="alert alert-danger">{error}</div>}
      {loading && <div className="progress mb-3" style={{ height: 3 }}><div className="progress-bar progress-bar-striped progress-bar-animated w-100" /></div>}

      {/* Stat cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <StatCard title="Total Credits" value={data?.totalCredits || 0} subtitle="Earned so far" />
        </div>
        <div className="col-sm-6 col-lg-3">
          <StatCard
            title="CGPA"
            value={Number(data?.student?.cgpa || 0).toFixed(2)}
            subtitle="Current academic score"
            accentColor="#3b82f6"
          />
        </div>
        <div className="col-sm-6 col-lg-3">
          <StatCard
            title="Attendance %"
            value={`${Number(data?.student?.attendance || 0).toFixed(1)}%`}
            subtitle="Overall attendance"
            accentColor="#f97316"
          />
        </div>
        <div className="col-sm-6 col-lg-3">
          <StatCard title="Selected Skills" value={data?.student?.selectedSkills?.length || 0} subtitle="Learning tracks" accentColor="#06d6a0" />
        </div>
        <div className="col-sm-6 col-lg-3">
          <StatCard title="Assessments Attempted" value={attempts.length} subtitle="Across all levels" accentColor="#ffd166" />
        </div>
        <div className="col-sm-6 col-lg-3">
          <StatCard
            title="Levels Passed"
            value={new Set(attempts.filter((a) => a.passed).map((a) => `${a.assessment?.skill?._id || a.assessment}-${a.levelCompleted}`)).size}
            subtitle="Unique level clears"
            accentColor="#ef476f"
          />
        </div>
      </div>

      <div className="row g-3">
        {/* Level Progress Chart */}
        <div className="col-lg-8">
          <div className="ll-chart-card">
            <h6 className="fw-bold mb-3">Level Completion Progress</h6>
            {levelData.length === 0 && !loading ? (
              <p className="text-muted" style={{ fontSize: ".88rem" }}>No assessment data yet. Start an assessment to track your progress.</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={levelData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="level" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip formatter={(v) => [`${v}%`, "Completion"]} />
                  <Bar dataKey="completionPercentage" fill="var(--ll-primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Recent attempts */}
        <div className="col-lg-4">
          <div className="ll-chart-card h-100" style={{ maxHeight: 340, overflowY: "auto" }}>
            <h6 className="fw-bold mb-3">Recent Attempts</h6>
            {attempts.length === 0 && !loading ? (
              <p className="text-muted" style={{ fontSize: ".88rem" }}>No attempts yet.</p>
            ) : (
              attempts.slice(0, 8).map((item) => (
                <div
                  key={item._id}
                  className="d-flex justify-content-between align-items-center py-2"
                  style={{ borderBottom: "1px solid #f0f2f5" }}
                >
                  <div>
                    <div className="fw-semibold" style={{ fontSize: ".88rem" }}>
                      {item.assessment?.skill?.name || "Skill"} – L{item.levelCompleted}
                    </div>
                    <div className="text-muted" style={{ fontSize: ".78rem" }}>
                      Attempt #{item.attemptNumber}
                    </div>
                    <div style={{ fontSize: ".75rem" }}>
                      <span className={`badge ${item.reviewStatus === "approved" ? "bg-success" : item.reviewStatus === "rejected" ? "bg-danger" : "bg-warning text-dark"}`}>
                        {item.reviewStatus === "approved" ? "Approved" : item.reviewStatus === "rejected" ? "Rejected" : "Pending"}
                      </span>
                    </div>
                    {item.reviewStatus === "rejected" && item.reviewFeedback && (
                      <div className="text-danger" style={{ fontSize: ".74rem", maxWidth: 200 }}>
                        Feedback: {item.reviewFeedback}
                      </div>
                    )}
                  </div>
                  <div className="text-end">
                    <span
                      className="fw-bold"
                      style={{ color: item.passed ? "var(--ll-success)" : "var(--ll-secondary)", fontSize: ".9rem" }}
                    >
                      {item.score}%
                    </span>
                    <div style={{ fontSize: ".75rem", color: "#6b7280" }}>
                      {item.reviewStatus === "approved" ? `+${item.creditsAwarded || 0} cr` : "Credits pending"}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;

