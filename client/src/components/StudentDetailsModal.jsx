import { useEffect, useState } from "react";
import { studentService } from "../services/studentService";
import "./StudentDetailsModal.css";

const StudentDetailsModal = ({ studentId, onClose, isOpen, fetchFunction = studentService.getStudentFullDetails }) => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!isOpen || !studentId) return;
    
    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetchFunction(studentId);
        setStudent(response.data);
      } catch (err) {
        setError(err.message || "Failed to load student details");
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [isOpen, studentId, fetchFunction]);

  if (!isOpen) return null;

  return (
    <div className="modal d-block" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {student?.basicInfo?.name || "Student Details"}
              <span className="badge bg-info ms-2">{student?.basicInfo?.email}</span>
            </h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>

          <div className="modal-body">
            {error && <div className="alert alert-danger mb-3">{error}</div>}

            {loading && (
              <div className="text-center py-5">
                <div className="spinner-border" />
                <p className="text-muted mt-2">Loading student details...</p>
              </div>
            )}

            {student && !loading && (
              <>
                {/* Tab Navigation */}
                <ul className="nav nav-tabs mb-3" style={{ overflowX: "auto" }}>
                  {[
                    { key: "overview", label: "📋 Overview", icon: "📋" },
                    { key: "academics", label: "📚 Academics", icon: "📚" },
                    { key: "assessments", label: "⚡ Assessments", icon: "⚡" },
                    { key: "certifications", label: "📜 Certs", icon: "📜" },
                    { key: "internships", label: "💼 Internships", icon: "💼" },
                    { key: "skills", label: "🎯 Skills", icon: "🎯" }
                  ].map((tab) => (
                    <li key={tab.key} className="nav-item">
                      <button
                        className={`nav-link ${activeTab === tab.key ? "active" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                        style={{ whiteSpace: "nowrap" }}
                      >
                        {tab.label}
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Overview Tab */}
                {activeTab === "overview" && (
                  <div className="row g-3">
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-body">
                          <h6 className="card-title fw-bold mb-3">Personal Information</h6>
                          <div className="detail-row">
                            <span className="label">Name:</span>
                            <span className="value">{student.basicInfo.name}</span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Email:</span>
                            <span className="value text-break">{student.basicInfo.email}</span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Register No:</span>
                            <span className="value">{student.basicInfo.registerNumber || "N/A"}</span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Department:</span>
                            <span className="value">{student.basicInfo.department}</span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Year:</span>
                            <span className="value">Year {student.basicInfo.year}</span>
                          </div>
                          {student.basicInfo.lastLoginAt && (
                            <div className="detail-row">
                              <span className="label">Last Login:</span>
                              <span className="value small text-muted">
                                {new Date(student.basicInfo.lastLoginAt).toLocaleString()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-body">
                          <h6 className="card-title fw-bold mb-3">Credits Summary</h6>
                          <div className="detail-row">
                            <span className="label">Total Credits:</span>
                            <span className="value"><strong className="fs-5">{student.academics.totalCredits}</strong></span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Assessment:</span>
                            <span className="value">
                              <span className="badge bg-primary">{student.academics.assessmentCredits}</span>
                            </span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Certification:</span>
                            <span className="value">
                              <span className="badge bg-info text-dark">{student.academics.certificationCredits}</span>
                            </span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Internship:</span>
                            <span className="value">
                              <span className="badge bg-warning text-dark">{student.academics.internshipCredits}</span>
                            </span>
                          </div>
                          <hr />
                          <h6 className="fw-bold mb-2">Performance</h6>
                          <div className="detail-row">
                            <span className="label">CGPA:</span>
                            <span className="value">
                              <strong className={student.academics.cgpa > 7 ? "text-success" : "text-warning"}>
                                {student.academics.cgpa.toFixed(2)}/10
                              </strong>
                            </span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Attendance:</span>
                            <span className="value">
                              <strong className={student.academics.attendance >= 75 ? "text-success" : "text-danger"}>
                                {student.academics.attendance}%
                              </strong>
                            </span>
                          </div>
                          <div className="detail-row">
                            <span className="label">Average Score:</span>
                            <span className="value">
                              <strong>{Number(student.assessmentSummary?.averageScore || 0).toFixed(2)}%</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Academics Tab */}
                {activeTab === "academics" && (
                  <div>
                    <h6 className="fw-bold mb-3">Level Progress</h6>
                    {student.levelProgress.map((lp) => (
                      <div key={lp.level} className="mb-2">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="small fw-semibold">Level {lp.level}</span>
                          <span className="small text-muted">
                            {lp.passed}/{lp.attempts} passed · {lp.percentage}%
                          </span>
                        </div>
                        <div className="progress" style={{ height: "8px" }}>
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
                )}

                {/* Assessments Tab */}
                {activeTab === "assessments" && (
                  <div>
                    <h6 className="fw-bold mb-3">Assessment Summary</h6>
                    <div className="row g-2 mb-3">
                      <div className="col-md-3">
                        <div className="card border-0 bg-light">
                          <div className="card-body text-center py-2">
                            <p className="small text-muted mb-1">Total Tests</p>
                            <h5 className="mb-0">{student.assessmentSummary.totalTests}</h5>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="card border-0 bg-light">
                          <div className="card-body text-center py-2">
                            <p className="small text-muted mb-1">Passed</p>
                            <h5 className="mb-0 text-success">{student.assessmentSummary.passed}</h5>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="card border-0 bg-light">
                          <div className="card-body text-center py-2">
                            <p className="small text-muted mb-1">Average Score</p>
                            <h5 className="mb-0">{student.assessmentSummary.averageScore}%</h5>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-3">
                        <div className="card border-0 bg-light">
                          <div className="card-body text-center py-2">
                            <p className="small text-muted mb-1">Best Score</p>
                            <h5 className="mb-0 text-success">{student.assessmentSummary.bestScore}%</h5>
                          </div>
                        </div>
                      </div>
                    </div>

                    <h6 className="fw-bold mb-2">Recent Attempts</h6>
                    <div className="table-responsive" style={{ maxHeight: "300px", overflowY: "auto" }}>
                      <table className="table table-sm table-hover">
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
                              <td className="small">{att.assessmentTitle}</td>
                              <td className="small">{att.skillName}</td>
                              <td className="small fw-semibold">{att.score}%</td>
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
                      {student.attempts.length === 0 && (
                        <p className="text-muted text-center py-3 small">No attempts yet</p>
                      )}
                    </div>

                    {student.programmingStats && (
                      <>
                        <h6 className="fw-bold mt-3 mb-2">Programming Performance</h6>
                        <div className="row g-2">
                          <div className="col-md-4">
                            <div className="card border-0 bg-light">
                              <div className="card-body text-center py-2">
                                <p className="small text-muted mb-1">Coding Attempts</p>
                                <h5 className="mb-0">{student.programmingStats.totalAttempts}</h5>
                              </div>
                            </div>
                          </div>
                          <div className="col-md-4">
                            <div className="card border-0 bg-light">
                              <div className="card-body text-center py-2">
                                <p className="small text-muted mb-1">Success Rate</p>
                                <h5 className="mb-0">{student.programmingStats.successRate}%</h5>
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Certifications Tab */}
                {activeTab === "certifications" && (
                  <div>
                    {student.certifications.length === 0 ? (
                      <p className="text-muted text-center py-4">No certifications yet</p>
                    ) : (
                      <div className="row g-3">
                        {student.certifications.map((cert) => (
                          <div key={cert.id} className="col-md-6">
                            <div className="card h-100">
                              <div className="card-body">
                                <div className="d-flex justify-content-between align-items-start mb-2">
                                  <h6 className="card-title mb-0">{cert.title}</h6>
                                  <span className={`badge ${cert.status === "approved" ? "bg-success" : cert.status === "pending" ? "bg-warning" : "bg-danger"}`}>
                                    {cert.status}
                                  </span>
                                </div>
                                <p className="text-muted small mb-2">{cert.platform}</p>
                                <div className="detail-row">
                                  <span className="label small">Level:</span>
                                  <span className="value small">{cert.level}</span>
                                </div>
                                <div className="detail-row">
                                  <span className="label small">Credits:</span>
                                  <span className="value small">
                                    <span className="badge bg-info">{cert.creditsAssigned}</span>
                                  </span>
                                </div>
                                <div className="detail-row">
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
                      <p className="text-muted text-center py-4">No internships yet</p>
                    ) : (
                      <div className="row g-3">
                        {student.internships.map((internship) => (
                          <div key={internship.id} className="col-md-6">
                            <div className="card h-100">
                              <div className="card-body">
                                <div className="d-flex justify-content-between align-items-start mb-2">
                                  <h6 className="card-title mb-0">{internship.title}</h6>
                                  <span className={`badge ${internship.status === "approved" ? "bg-success" : internship.status === "pending" ? "bg-warning" : "bg-danger"}`}>
                                    {internship.status}
                                  </span>
                                </div>
                                <p className="text-muted small mb-2">📍 {internship.company}</p>
                                <div className="detail-row">
                                  <span className="label small">Duration:</span>
                                  <span className="value small">{internship.duration}</span>
                                </div>
                                <div className="detail-row">
                                  <span className="label small">Credits:</span>
                                  <span className="value small">
                                    <span className="badge bg-warning text-dark">{internship.creditsAssigned}</span>
                                  </span>
                                </div>
                                <div className="detail-row">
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
                  <div className="row g-3">
                    <div className="col-md-6">
                      <h6 className="fw-bold mb-3">Completed Skills ({student.skills.completed.length})</h6>
                      {student.skills.completed.length === 0 ? (
                        <p className="text-muted small">No completed skills</p>
                      ) : (
                        <div className="d-flex flex-wrap gap-2">
                          {student.skills.completed.map((skill) => (
                            <span key={skill.id} className="badge bg-success">
                              ✓ {skill.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="col-md-6">
                      <h6 className="fw-bold mb-3">Ongoing Skills ({student.skills.ongoing.length})</h6>
                      {student.skills.ongoing.length === 0 ? (
                        <p className="text-muted small">No ongoing skills</p>
                      ) : (
                        <div className="d-flex flex-wrap gap-2">
                          {student.skills.ongoing.map((skill) => (
                            <span key={skill.id} className="badge bg-info text-dark">
                              → {skill.name} ({Math.round(skill.progress)}%)
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {student.skills.weak.length > 0 && (
                      <div className="col-12">
                        <h6 className="fw-bold mb-3">Weak Areas</h6>
                        <div className="d-flex flex-wrap gap-2">
                          {student.skills.weak.map((skill, idx) => (
                            <span key={idx} className="badge bg-warning text-dark">
                              ⚠️ {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDetailsModal;
