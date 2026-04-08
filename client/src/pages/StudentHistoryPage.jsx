import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useApiData } from "../hooks/useApiData";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard", path: "/student/dashboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments", path: "/student/assessments" },
  { label: "Submissions", path: "/student/submissions" },
  { label: "History", path: "/student/history" }
];

const statusBadgeClass = (status) => {
  if (status === "approved") return "bg-success";
  if (status === "rejected") return "bg-danger";
  return "bg-warning text-dark";
};

const formatDate = (value) => {
  if (!value) return "-";
  return new Date(value).toLocaleString();
};

const StudentHistoryPage = () => {
  const { user } = useAuth();
  const { data, loading, error } = useApiData(() => studentService.getDashboard(), [user?.email]);

  const attempts = data?.attempts || [];
  const certifications = data?.certifications || [];
  const internships = data?.internships || [];
  const competitions = data?.competitions || [];

  return (
    <DashboardLayout title="My History" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {loading && (
        <div className="progress mb-3" style={{ height: 3 }}>
          <div className="progress-bar progress-bar-striped progress-bar-animated w-100" />
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="card-section text-center">
            <div className="small text-muted">My Attempts</div>
            <div className="fw-bold fs-4">{attempts.length}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card-section text-center">
            <div className="small text-muted">My Certificates</div>
            <div className="fw-bold fs-4">{certifications.length}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card-section text-center">
            <div className="small text-muted">My Internships</div>
            <div className="fw-bold fs-4">{internships.length}</div>
          </div>
        </div>
        <div className="col-6 col-lg-3">
          <div className="card-section text-center">
            <div className="small text-muted">My Competitions</div>
            <div className="fw-bold fs-4">{competitions.length}</div>
          </div>
        </div>
      </div>

      <div className="card ll-chart-card mb-4">
        <div className="card-body">
          <h6 className="fw-bold mb-3">My Attempts</h6>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>Skill</th>
                  <th>Level</th>
                  <th>Attempt</th>
                  <th>Score</th>
                  <th>Credits</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attempts.length === 0 ? (
                  <tr><td colSpan={7} className="text-center text-muted py-4">No attempts recorded yet.</td></tr>
                ) : attempts.map((item) => (
                  <tr key={item._id}>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>{item.assessment?.skill?.name || "-"}</td>
                    <td>L{item.levelCompleted}</td>
                    <td>#{item.attemptNumber}</td>
                    <td className="fw-semibold">{item.score}%</td>
                    <td>{item.creditsAwarded || 0}</td>
                    <td><span className={`badge ${item.passed ? "bg-success" : "bg-danger"}`}>{item.passed ? "Passed" : "Failed"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-4">
          <div className="card ll-chart-card h-100">
            <div className="card-body">
              <h6 className="fw-bold mb-3">My Certificates</h6>
              <div className="d-flex flex-column gap-3">
                {certifications.length === 0 ? (
                  <p className="text-muted mb-0">No certifications submitted yet.</p>
                ) : certifications.map((item) => (
                  <div key={item._id} className="border rounded-3 p-3">
                    <div className="d-flex justify-content-between gap-2 mb-1">
                      <div className="fw-semibold">{item.certificateTitle}</div>
                      <span className={`badge ${statusBadgeClass(item.status)}`}>{item.status}</span>
                    </div>
                    <div className="small text-muted">{item.platformName}</div>
                    <div className="small text-muted">Credits: {item.creditsAssigned || 0}</div>
                    <div className="small text-muted">{formatDate(item.createdAt)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-4">
          <div className="card ll-chart-card h-100">
            <div className="card-body">
              <h6 className="fw-bold mb-3">My Internships</h6>
              <div className="d-flex flex-column gap-3">
                {internships.length === 0 ? (
                  <p className="text-muted mb-0">No internships submitted yet.</p>
                ) : internships.map((item) => (
                  <div key={item._id} className="border rounded-3 p-3">
                    <div className="d-flex justify-content-between gap-2 mb-1">
                      <div className="fw-semibold">{item.internshipTitle}</div>
                      <span className={`badge ${statusBadgeClass(item.status)}`}>{item.status}</span>
                    </div>
                    <div className="small text-muted">{item.companyName}</div>
                    <div className="small text-muted">Duration: {item.duration}</div>
                    <div className="small text-muted">Credits: {item.creditsAssigned || 0}</div>
                    <div className="small text-muted">{formatDate(item.createdAt)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-4">
          <div className="card ll-chart-card h-100">
            <div className="card-body">
              <h6 className="fw-bold mb-3">My Competitions</h6>
              <div className="d-flex flex-column gap-3">
                {competitions.length === 0 ? (
                  <p className="text-muted mb-0">No competitions submitted yet.</p>
                ) : competitions.map((item) => (
                  <div key={item._id} className="border rounded-3 p-3">
                    <div className="d-flex justify-content-between gap-2 mb-1">
                      <div className="fw-semibold">{item.competitionTitle}</div>
                      <span className={`badge ${statusBadgeClass(item.status)}`}>{item.status}</span>
                    </div>
                    <div className="small text-muted">{item.organizerName}</div>
                    {item.achievementNote && <div className="small">{item.achievementNote}</div>}
                    <div className="small text-muted">Credits: {item.creditsAssigned || 0}</div>
                    <div className="small text-muted">{formatDate(item.createdAt)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentHistoryPage;
