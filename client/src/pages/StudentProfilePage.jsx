import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/layout/DashboardLayout";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Student Dashboard", path: "/student/dashboard" },
  { label: "My Profile", path: "/student/profile" }
];

const StudentProfilePage = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!user?.id) return;

    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await studentService.getStudentFullDetails(user.id);
        setStudent(response.data);
      } catch (err) {
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [user]);

  if (!user) {
    return (
      <DashboardLayout title="My Profile" navItems={navItems}>
        <div className="alert alert-danger">Please log in to view your profile.</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}

      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border" />
          <p className="text-muted mt-2">Loading your profile...</p>
        </div>
      )}

      {student && !loading && (
        <>
          {/* Profile Header */}
          <div className="card mb-4 border-0 shadow-sm" style={{ background: "linear-gradient(135deg, var(--ll-primary, #7c3aed) 0%, #6d28d9 100%)", color: "white" }}>
            <div className="card-body p-4">
              <div className="row align-items-center">
                <div className="col">
                  <h2 className="card-title mb-1">{student.basicInfo.name}</h2>
                  <p className="mb-2 opacity-75">{student.basicInfo.email}</p>
                  <div className="d-flex gap-3 flex-wrap">
                    <span>📚 {student.basicInfo.department} • Year {student.basicInfo.year}</span>
                    <span>🏆 {student.academics.totalCredits} Total Credits</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="row g-3 mb-4">
            <div className="col-md-6 col-lg-3">
              <div className="card h-100">
                <div className="card-body text-center">
                  <h6 className="text-muted mb-2">CGPA</h6>
                  <h3 className={student.academics.cgpa > 7 ? "text-success" : "text-warning"}>
                    {student.academics.cgpa.toFixed(2)}
                  </h3>
                  <p className="small text-muted mb-0">out of 10.00</p>
                </div>
              </div>
            </div>
            <div className="col-md-6 col-lg-3">
              <div className="card h-100">
                <div className="card-body text-center">
                  <h6 className="text-muted mb-2">Attendance</h6>
                  <h3 className={student.academics.attendance >= 75 ? "text-success" : "text-danger"}>
                    {student.academics.attendance}%
                  </h3>
                  <p className="small text-muted mb-0">
                    {student.academics.attendance >= 75 ? "✓ On Track" : "⚠️ Low Attendance"}
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-6 col-lg-3">
              <div className="card h-100">
                <div className="card-body text-center">
                  <h6 className="text-muted mb-2">Assessments</h6>
                  <h3 className="text-primary">{student.assessmentSummary.totalTests}</h3>
                  <p className="small text-muted mb-0">{student.assessmentSummary.passed} passed</p>
                </div>
              </div>
            </div>
            <div className="col-md-6 col-lg-3">
              <div className="card h-100">
                <div className="card-body text-center">
                  <h6 className="text-muted mb-2">Skills</h6>
                  <h3 className="text-info">{student.skills.completed.length}</h3>
                  <p className="small text-muted mb-0">completed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <ul className="nav nav-tabs mb-4" style={{ borderBottom: "2px solid #e5e7eb" }}>
            {[
              { key: "overview", label: "📋 Overview" },
              { key: "academics", label: "📚 Academics" },
              { key: "assessments", label: "⚡ Assessments" },
              { key: "certifications", label: "📜 Certifications" },
              { key: "internships", label: "💼 Internships" },
              { key: "skills", label: "🎯 Skills" }
            ].map((tab) => (
              <li key={tab.key} className="nav-item">
                <button
                  className={`nav-link px-3 py-2 ${activeTab === tab.key ? "active" : ""}`}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    borderBottom: activeTab === tab.key ? "3px solid var(--ll-primary, #7c3aed)" : "none",
                    color: activeTab === tab.key ? "var(--ll-primary, #7c3aed)" : "#6b7280"
                  }}
                >
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>

          {/* Tab Content */}
          <div className="tab-content">
            {/* Overview Tab */}
            {activeTab === "overview" && (
              <div className="row g-4">
                <div className="col-lg-6">
                  <div className="card h-100">
                    <div className="card-body">
                      <h6 className="card-title fw-bold mb-3">Personal Information</h6>
                      <div className="detail-row-profile">
                        <span className="label">Name:</span>
                        <span className="value">{student.basicInfo.name}</span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Email:</span>
                        <span className="value text-break small">{student.basicInfo.email}</span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Department:</span>
                        <span className="value">{student.basicInfo.department}</span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Year:</span>
                        <span className="value">Year {student.basicInfo.year}</span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Member Since:</span>
                        <span className="value small text-muted">
                          {new Date(student.basicInfo.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-lg-6">
                  <div className="card h-100">
                    <div className="card-body">
                      <h6 className="card-title fw-bold mb-3">Credits Breakdown</h6>
                      <div className="detail-row-profile">
                        <span className="label">Total Credits:</span>
                        <span className="value fw-bold">{student.academics.totalCredits}</span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Assessments:</span>
                        <span className="value"><span className="badge bg-primary">{student.academics.assessmentCredits}</span></span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Certifications:</span>
                        <span className="value"><span className="badge bg-info text-dark">{student.academics.certificationCredits}</span></span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Internships:</span>
                        <span className="value"><span className="badge bg-warning text-dark">{student.academics.internshipCredits}</span></span>
                      </div>
                      <div className="detail-row-profile">
                        <span className="label">Other:</span>
                        <span className="value">
                          <span className="badge bg-secondary">
                            {student.academics.totalCredits - student.academics.assessmentCredits - student.academics.certificationCredits - student.academics.internshipCredits}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Academics Tab */}
            {activeTab === "academics" && (
              <div className="card">
                <div className="card-body">
                  <h6 className="fw-bold mb-4">Level Progress</h6>
                  {student.levelProgress.map((lp) => (
                    <div key={lp.level} className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="fw-semibold">Level {lp.level}</span>
                        <span className="small text-muted">
                          {lp.passed}/{lp.attempts} passed · {lp.percentage}%
                        </span>
                      </div>
                      <div className="progress" style={{ height: "10px" }}>
                        <div
                          className="progress-bar"
                          style={{
                            width: `${lp.percentage}%`,
                            backgroundColor: lp.percentage >= 80 ? "#28a745" : lp.percentage >= 50 ? "#ffc107" : "#dc3545"
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Assessments Tab */}
            {activeTab === "assessments" && (
              <div className="card">
                <div className="card-body">
                  <h6 className="fw-bold mb-3">Assessment Performance</h6>
                  <div className="row g-3 mb-4">
                    <div className="col-md-3">
                      <div className="bg-light p-3 rounded text-center">
                        <p className="small text-muted mb-1">Total Tests</p>
                        <h5 className="mb-0">{student.assessmentSummary.totalTests}</h5>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="bg-light p-3 rounded text-center">
                        <p className="small text-muted mb-1">Passed</p>
                        <h5 className="mb-0 text-success">{student.assessmentSummary.passed}</h5>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="bg-light p-3 rounded text-center">
                        <p className="small text-muted mb-1">Avg Score</p>
                        <h5 className="mb-0">{student.assessmentSummary.averageScore}%</h5>
                      </div>
                    </div>
                    <div className="col-md-3">
                      <div className="bg-light p-3 rounded text-center">
                        <p className="small text-muted mb-1">Best Score</p>
                        <h5 className="mb-0 text-success">{student.assessmentSummary.bestScore}%</h5>
                      </div>
                    </div>
                  </div>

                  <h6 className="fw-bold mb-2">Recent Attempts</h6>
                  {student.attempts.length === 0 ? (
                    <p className="text-muted text-center py-4">No assessment attempts yet</p>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover">
                        <thead className="table-light">
                          <tr>
                            <th>Assessment</th>
                            <th>Skill</th>
                            <th>Score</th>
                            <th>Status</th>
                            <th>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {student.attempts.slice(0, 10).map((att) => (
                            <tr key={att.id}>
                              <td className="fw-semibold small">{att.assessmentTitle}</td>
                              <td className="small">{att.skillName}</td>
                              <td className="fw-semibold">{att.score}%</td>
                              <td>
                                <span className={`badge ${att.passed ? "bg-success" : "bg-danger"}`}>
                                  {att.passed ? "✓ Pass" : "✗ Fail"}
                                </span>
                              </td>
                              <td className="small text-muted">{new Date(att.createdAt).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Certifications Tab */}
            {activeTab === "certifications" && (
              <div>
                {student.certifications.length === 0 ? (
                  <div className="text-center py-5">
                    <p className="text-muted">No certifications yet</p>
                  </div>
                ) : (
                  <div className="row g-3">
                    {student.certifications.map((cert) => (
                      <div key={cert.id} className="col-md-6 col-lg-4">
                        <div className="card h-100">
                          <div className="card-body">
                            <div className="d-flex justify-content-between align-items-start mb-2">
                              <h6 className="card-title mb-0 flex-grow-1">{cert.title}</h6>
                              <span className={`badge ms-2 ${cert.status === "approved" ? "bg-success" : cert.status === "pending" ? "bg-warning" : "bg-danger"}`}>
                                {cert.status}
                              </span>
                            </div>
                            <p className="text-muted small mb-2">{cert.platform}</p>
                            <div className="detail-row-profile">
                              <span className="label small">Level:</span>
                              <span className="value small">{cert.level}</span>
                            </div>
                            <div className="detail-row-profile">
                              <span className="label small">Credits:</span>
                              <span className="value small"><span className="badge bg-info">{cert.creditsAssigned}</span></span>
                            </div>
                            <div className="detail-row-profile">
                              <span className="label small">Date:</span>
                              <span className="value small text-muted">{new Date(cert.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Internships Tab */}
            {activeTab === "internships" && (
              <div>
                {student.internships.length === 0 ? (
                  <div className="text-center py-5">
                    <p className="text-muted">No internships yet</p>
                  </div>
                ) : (
                  <div className="row g-3">
                    {student.internships.map((internship) => (
                      <div key={internship.id} className="col-md-6 col-lg-4">
                        <div className="card h-100">
                          <div className="card-body">
                            <div className="d-flex justify-content-between align-items-start mb-2">
                              <h6 className="card-title mb-0 flex-grow-1">{internship.title}</h6>
                              <span className={`badge ms-2 ${internship.status === "approved" ? "bg-success" : internship.status === "pending" ? "bg-warning" : "bg-danger"}`}>
                                {internship.status}
                              </span>
                            </div>
                            <p className="text-muted small mb-2">📍 {internship.company}</p>
                            <div className="detail-row-profile">
                              <span className="label small">Duration:</span>
                              <span className="value small">{internship.duration}</span>
                            </div>
                            <div className="detail-row-profile">
                              <span className="label small">Credits:</span>
                              <span className="value small"><span className="badge bg-warning text-dark">{internship.creditsAssigned}</span></span>
                            </div>
                            <div className="detail-row-profile">
                              <span className="label small">Date:</span>
                              <span className="value small text-muted">{new Date(internship.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Skills Tab */}
            {activeTab === "skills" && (
              <div className="row g-4">
                <div className="col-lg-4">
                  <div className="card h-100">
                    <div className="card-body">
                      <h6 className="card-title fw-bold mb-3">✓ Completed ({student.skills.completed.length})</h6>
                      {student.skills.completed.length === 0 ? (
                        <p className="text-muted small">No completed skills</p>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {student.skills.completed.map((skill) => (
                            <span key={skill.id} className="badge bg-success py-2">
                              {skill.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="col-lg-4">
                  <div className="card h-100">
                    <div className="card-body">
                      <h6 className="card-title fw-bold mb-3">→ Ongoing ({student.skills.ongoing.length})</h6>
                      {student.skills.ongoing.length === 0 ? (
                        <p className="text-muted small">No ongoing skills</p>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {student.skills.ongoing.map((skill) => (
                            <div key={skill.id} className="badge bg-info text-dark py-2" style={{ textAlign: "left" }}>
                              {skill.name} ({Math.round(skill.progress)}%)
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {student.skills.weak.length > 0 && (
                  <div className="col-lg-4">
                    <div className="card h-100">
                      <div className="card-body">
                        <h6 className="card-title fw-bold mb-3">⚠️ Weak Areas ({student.skills.weak.length})</h6>
                        <div className="d-flex flex-column gap-2">
                          {student.skills.weak.map((skill, idx) => (
                            <span key={idx} className="badge bg-warning text-dark py-2">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <style>{`
        .detail-row-profile {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem 0;
          border-bottom: 1px solid #f0f0f0;
        }
        .detail-row-profile:last-child {
          border-bottom: none;
        }
        .detail-row-profile .label {
          font-weight: 600;
          color: #666;
        }
        .detail-row-profile .value {
          text-align: right;
          color: #333;
        }
      `}</style>
    </DashboardLayout>
  );
};

export default StudentProfilePage;
