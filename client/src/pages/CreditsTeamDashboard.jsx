import { useEffect, useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import EditStudentModal from "../components/EditStudentModal";
import { creditsService } from "../services/creditsService";

const navItems = [
  { label: "Credits Dashboard", path: "/credits/dashboard" },
  { label: "Leaderboard", path: "/leaderboard" }
];

const TABS = [
  { key: "new-students", label: "New Students", icon: "👤" },
  { key: "student-credits", label: "Student Credits", icon: "📊" },
  { key: "assessment-reviews", label: "Assessment Reviews", icon: "🎥" },
  { key: "certifications", label: "Certifications", icon: "🎓" },
  { key: "internships", label: "Internships", icon: "💼" },
  { key: "competitions", label: "Competitions", icon: "🏆" },
  { key: "projects", label: "Projects", icon: "🛠️" },
  { key: "levels", label: "Level Credits", icon: "📈" },
  { key: "faculty", label: "Faculty Data", icon: "👩‍🏫" },
  { key: "catalog", label: "Opportunity Catalog", icon: "🗂️" }
];

const defaultOpportunityForm = {
  type: "certification",
  title: "",
  providerName: "",
  description: "",
  level: "basic",
  duration: "",
  registrationUrl: "",
  expiresAt: "",
  defaultCreditPoints: 0
};


const CreditsTeamDashboard = () => {
  const [activeTab, setActiveTab] = useState("new-students");
  const [pending, setPending] = useState({ certifications: [], internships: [], competitions: [], projects: [], levelCompletions: [], assessmentReviews: [] });
  const [assessmentReviews, setAssessmentReviews] = useState([]);
  const [assessmentReviewFilter, setAssessmentReviewFilter] = useState("all");
  const [analytics, setAnalytics] = useState(null);
  const [facultyInsights, setFacultyInsights] = useState([]);
  const [newStudentLogins, setNewStudentLogins] = useState([]);
  const [studentCreditsData, setStudentCreditsData] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [opportunityForm, setOpportunityForm] = useState(defaultOpportunityForm);
  const [creditPoints, setCreditPoints] = useState("0");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savingOpportunity, setSavingOpportunity] = useState(false);
  const [filterDept, setFilterDept] = useState("");
  const [filterYear, setFilterYear] = useState("");
  const [sortBy, setSortBy] = useState("totalCredits");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedStudentForEdit, setSelectedStudentForEdit] = useState(null);
  const [assessmentFeedback, setAssessmentFeedback] = useState({});
  const [assessmentOverride, setAssessmentOverride] = useState({});
  const [submissionCreditDraft, setSubmissionCreditDraft] = useState({});

  const showMsg = (msg, isErr = false) => {
    if (isErr) { setError(msg); setMessage(""); }
    else { setMessage(msg); setError(""); }
    setTimeout(() => { setMessage(""); setError(""); }, 4000);
  };

  const fetchData = async () => {
    try {
      const [penRes, assessmentReviewsRes, analyticsRes, facultyRes, newLoginsRes, creditsRes, oppRes] = await Promise.all([
        creditsService.getPendingSubmissions(),
        creditsService.getAssessmentReviews("all"),
        creditsService.getAnalytics(),
        creditsService.getFacultyInsights(),
        creditsService.getNewStudentLogins(24),
        creditsService.getStudentCreditsBreakdown(),
        creditsService.getOpportunities()
      ]);
      setPending(penRes.data || { certifications: [], internships: [], competitions: [], projects: [], levelCompletions: [], assessmentReviews: [] });
      setAssessmentReviews(assessmentReviewsRes.data || []);
      setAnalytics(analyticsRes.data || null);
      setFacultyInsights(facultyRes?.data || []);
      setNewStudentLogins(newLoginsRes?.data?.newLogins || []);
      setStudentCreditsData(creditsRes?.data || []);
      setOpportunities(oppRes?.data || []);
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const review = async (submissionType, submissionId, action) => {
    try {
      if (action === "approve") {
        await creditsService.approveSubmission({
          submissionType,
          submissionId,
          creditPoints: Number(creditPoints) || undefined
        });
      } else {
        await creditsService.rejectSubmission({
          submissionType,
          submissionId,
          reviewNotes: "Needs further revision"
        });
      }
      showMsg(`Submission ${action}d successfully.`);
      fetchData();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const reviewAssessment = async (attemptId, action) => {
    try {
      const feedback = String(assessmentFeedback[attemptId] || "").trim();
      if (action === "approve") {
        await creditsService.approveAssessmentReview(attemptId, {
          creditPoints: Number(creditPoints) || undefined,
          feedback: feedback || undefined
        });
      } else {
        if (!feedback) {
          showMsg("Please add feedback before rejecting an assessment review.", true);
          return;
        }
        await creditsService.rejectAssessmentReview(attemptId, { feedback });
      }

      setAssessmentFeedback((prev) => ({ ...prev, [attemptId]: "" }));
      showMsg(`Assessment ${action}d successfully.`);
      fetchData();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const applyAssessmentOverride = async (attemptId) => {
    try {
      const form = assessmentOverride[attemptId] || {};
      const score = Number(form.score);
      const reviewNote = String(form.reviewNote || "").trim();

      if (Number.isNaN(score) || score < 0 || score > 100) {
        showMsg("Override score must be between 0 and 100.", true);
        return;
      }

      await creditsService.overrideAssessmentAttempt(attemptId, {
        score,
        reviewNote: reviewNote || undefined
      });

      showMsg("Assessment override updated successfully.");
      fetchData();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const saveSubmissionCredits = async (submissionType, submissionId) => {
    try {
      const key = `${submissionType}:${submissionId}`;
      const draft = submissionCreditDraft[key] || {};
      const nextPoints = Number(draft.creditPoints);
      const reviewNotes = String(draft.reviewNotes || "").trim();

      if (Number.isNaN(nextPoints) || nextPoints < 0) {
        showMsg("Credit points must be 0 or greater.", true);
        return;
      }

      await creditsService.updateSubmissionCreditPoints(submissionType, submissionId, {
        creditPoints: nextPoints,
        reviewNotes: reviewNotes || undefined
      });

      showMsg("Credit points updated successfully.");
      fetchData();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const handleEditStudent = (student) => {
    setSelectedStudentForEdit(student);
    setEditModalOpen(true);
  };

  const handleSaveStudent = () => {
    setEditModalOpen(false);
    setSelectedStudentForEdit(null);
    fetchData();
  };

  const createOpportunity = async (e) => {
    e.preventDefault();
    try {
      setSavingOpportunity(true);
      const payload = {
        ...opportunityForm,
        defaultCreditPoints: Number(opportunityForm.defaultCreditPoints) || 0
      };

      if (opportunityForm.type !== "certification") {
        delete payload.level;
      }
      if (opportunityForm.type !== "internship") {
        delete payload.duration;
      }
      if (!payload.description?.trim()) {
        delete payload.description;
      }
      if (!payload.duration?.trim()) {
        delete payload.duration;
      }
      if (!payload.registrationUrl?.trim()) {
        delete payload.registrationUrl;
      }
      if (!payload.expiresAt?.trim()) {
        delete payload.expiresAt;
      }

      await creditsService.createOpportunity(payload);
      setOpportunityForm(defaultOpportunityForm);
      showMsg("Opportunity published successfully.");
      fetchData();
    } catch (err) {
      showMsg(err.message, true);
    } finally {
      setSavingOpportunity(false);
    }
  };

  const toggleOpportunity = async (opportunity) => {
    try {
      await creditsService.updateOpportunity(opportunity._id, { isActive: !opportunity.isActive });
      showMsg(`Opportunity ${opportunity.isActive ? "disabled" : "activated"} successfully.`);
      fetchData();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const totalPending =
    (pending.assessmentReviews?.length || 0) +
    (pending.certifications?.length || 0) +
    (pending.internships?.length || 0) +
    (pending.competitions?.length || 0) +
    (pending.projects?.length || 0);

  const getFilteredCreditsData = () => {
    let filtered = [...studentCreditsData];
    if (filterDept) {
      filtered = filtered.filter((s) => s.department === filterDept);
    }
    if (filterYear) {
      filtered = filtered.filter((s) => s.year === Number(filterYear));
    }
    
    filtered.sort((a, b) => {
      if (sortBy === "totalCredits") return (b.totalCredits || 0) - (a.totalCredits || 0);
      if (sortBy === "cgpa") return (b.cgpa || 0) - (a.cgpa || 0);
      if (sortBy === "attendance") return (b.attendance || 0) - (a.attendance || 0);
      if (sortBy === "name") return String(a.name || "").localeCompare(String(b.name || ""));
      return 0;
    });
    return filtered;
  };

  const deptOptions = [...new Set(studentCreditsData.map((s) => s.department))];
  const yearOptions = [...new Set(studentCreditsData.map((s) => s.year))].sort();
  const getPendingCount = (key) => {
    if (key === "certifications") {
      return (pending.certifications || []).filter((item) => item.status === "pending").length;
    }
    if (key === "assessment-reviews") {
      return pending.assessmentReviews?.length || 0;
    }
    return Array.isArray(pending[key]) ? pending[key].length : 0;
  };

  const renderCards = (type) => {
    if (type === "new-students") {
      return (
        <div className="card ll-chart-card">
          <div className="card-body">
            <h6 className="fw-bold mb-3">👤 New Students (Last 24 Hours) - {newStudentLogins.length} students</h6>
            {newStudentLogins.length === 0 ? (
              <p className="text-muted text-center py-4">No new student logins in the last 24 hours.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Reg No</th>
                      <th>Department</th>
                      <th>Year</th>
                      <th>First Login Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {newStudentLogins.map((student) => (
                      <tr key={student._id || student.email}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span className="badge bg-success">New</span>
                            <span className="fw-semibold">{student.name}</span>
                          </div>
                        </td>
                        <td className="small">{student.email}</td>
                        <td className="small">{student.registerNumber || "N/A"}</td>
                        <td className="small">{student.department || "N/A"}</td>
                        <td className="small">{student.year || "N/A"}</td>
                        <td className="small text-muted">{new Date(student.lastLoginAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (type === "student-credits") {
      const filteredData = getFilteredCreditsData();
      return (
        <div className="card ll-chart-card">
          <div className="card-body">
            <h6 className="fw-bold mb-3">📊 Student Academic Info & Credits Breakdown</h6>

            
            <div className="row g-2 mb-3">
              <div className="col-12 col-md-3">
                <select className="form-select form-select-sm" value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
                  <option value="">All Departments</option>
                  {deptOptions.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-2">
                <select className="form-select form-select-sm" value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
                  <option value="">All Years</option>
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>Year {year}</option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-3">
                <select className="form-select form-select-sm" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                  <option value="totalCredits">Sort by Total Credits</option>
                  <option value="cgpa">Sort by CGPA</option>
                  <option value="attendance">Sort by Attendance</option>
                  <option value="name">Sort by Name</option>
                </select>
              </div>
            </div>

            {filteredData.length === 0 ? (
              <p className="text-muted text-center py-4">No students found matching filters.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Reg No</th>
                      <th>Department</th>
                      <th>Year</th>
                      <th>CGPA</th>
                      <th>Attend %</th>
                      <th colSpan="4" className="text-center">Credits</th>
                      <th>Total</th>
                      <th className="text-end">Actions</th>
                    </tr>
                    <tr style={{ fontSize: ".80rem" }}>
                      <th colSpan="7"></th>
                      <th className="text-center">Assess</th>
                      <th className="text-center">Cert</th>
                      <th className="text-center">Intern</th>
                      <th className="text-center">Other</th>
                      <th></th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredData.map((student) => (
                      <tr key={student.id}>
                        <td className="fw-semibold">{student.name}</td>
                        <td className="small text-muted">{student.email}</td>
                        <td className="small">{student.registerNumber || "N/A"}</td>
                        <td className="small">{student.department}</td>
                        <td className="small text-center">{student.year}</td>
                        <td>
                          <span className={student.cgpa > 0 ? "badge bg-success" : "text-muted"}>{student.cgpa || "-"}</span>
                        </td>
                        <td>
                          <span className={student.attendance >= 75 ? "text-success" : student.attendance >= 50 ? "text-warning" : "text-danger"}>{student.attendance}%</span>
                        </td>
                        <td className="text-center small"><span className="badge bg-primary">{student.credits.assessmentCredits}</span></td>
                        <td className="text-center small"><span className="badge bg-info text-dark">{student.credits.certificationCredits}</span></td>
                        <td className="text-center small"><span className="badge bg-warning text-dark">{student.credits.internshipCredits}</span></td>
                        <td className="text-center small"><span className="badge bg-secondary">{student.credits.totalCredits - student.credits.assessmentCredits - student.credits.certificationCredits - student.credits.internshipCredits}</span></td>
                        <td className="fw-bold text-center"><span className="badge bg-success" style={{ fontSize: ".95rem" }}>{student.credits.totalCredits}</span></td>
                        <td className="text-end">
                          <div className="d-flex gap-2 justify-content-end">
                            <button
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleEditStudent(student)}
                            >
                              ✏️ Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (type === "assessment-reviews") {
      const items = assessmentReviewFilter === "all"
        ? assessmentReviews
        : assessmentReviews.filter((item) => item.status === assessmentReviewFilter);
      if (items.length === 0) {
        return <p className="text-muted text-center py-4">No assessment reviews found for this filter.</p>;
      }

      return (
        <div className="card ll-chart-card">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="fw-bold mb-0">🎥 Credits Review Dashboard - Assessment Reviews</h6>
              <select
                className="form-select form-select-sm"
                style={{ maxWidth: 220 }}
                value={assessmentReviewFilter}
                onChange={(e) => setAssessmentReviewFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Student</th>
                    <th>Register No</th>
                    <th>Assessment</th>
                    <th>Score</th>
                    <th>Requested Credits</th>
                    <th>Submitted On</th>
                    <th>Status</th>
                    <th>Video</th>
                    <th>Feedback</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    (() => {
                      const reviewVideoUrl = item.videoUrl || item.video_url || "";
                      const statusClass = item.status === "approved"
                        ? "bg-success"
                        : item.status === "rejected"
                          ? "bg-danger"
                          : "bg-warning text-dark";
                      return (
                    <tr key={item.id || item._id}>
                      <td>
                        <div className="fw-semibold">{item.studentName || item.student?.name || "Student"}</div>
                        <div className="small text-muted">{item.studentEmail || item.student?.email}</div>
                      </td>
                      <td className="small text-muted">{item.registerNumber || item.studentId || item.student?._id || "-"}</td>
                      <td>
                        <div className="fw-semibold">{item.assessmentName || item.assessment?.title || "Assessment"}</div>
                        <div className="small text-muted">Level {item.level || item.levelCompleted || "-"} • Attempt #{item.attemptNumber}</div>
                      </td>
                      <td>
                        <span className={`badge ${item.passed ? "bg-success" : "bg-danger"}`}>{item.score}%</span>
                      </td>
                      <td>
                        <span className="badge bg-primary">{item.requestedCredits || 0}</span>
                      </td>
                      <td className="small text-muted">{new Date(item.submissionDate || item.createdAt).toLocaleString()}</td>
                      <td>
                        <span className={`badge ${statusClass}`}>{item.status || "pending"}</span>
                      </td>
                      <td>
                        {reviewVideoUrl ? (
                          <video
                            controls
                            preload="metadata"
                            style={{ width: 180, borderRadius: 8, border: "1px solid #e5e7eb" }}
                            src={reviewVideoUrl}
                          />
                        ) : (
                          <span className="small text-muted">No video URL</span>
                        )}
                      </td>
                      <td style={{ minWidth: 220 }}>
                        <textarea
                          className="form-control form-control-sm"
                          rows={2}
                          placeholder="Add review feedback"
                          value={assessmentFeedback[item.id || item._id] || item.feedback || ""}
                          onChange={(e) => setAssessmentFeedback((prev) => ({ ...prev, [item.id || item._id]: e.target.value }))}
                        />
                      </td>
                      <td>
                        {item.status === "pending" ? (
                          <div className="d-flex gap-2">
                            <button className="btn btn-sm btn-success" onClick={() => reviewAssessment(item.id || item._id, "approve")}>Approve</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => reviewAssessment(item.id || item._id, "reject")}>Reject</button>
                          </div>
                        ) : (
                          <div className="small text-muted">Already reviewed</div>
                        )}
                        <div className="border rounded-2 p-2 mt-2" style={{ minWidth: 220 }}>
                          <div className="small fw-semibold mb-1">Override Score</div>
                          <div className="d-flex gap-2 mb-2">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              className="form-control form-control-sm"
                              placeholder="Score"
                              value={assessmentOverride[item.id || item._id]?.score ?? item.score ?? ""}
                              onChange={(e) => setAssessmentOverride((prev) => ({
                                ...prev,
                                [item.id || item._id]: {
                                  ...(prev[item.id || item._id] || {}),
                                  score: e.target.value
                                }
                              }))}
                            />
                            <button className="btn btn-sm btn-outline-primary" onClick={() => applyAssessmentOverride(item.id || item._id)}>Save</button>
                          </div>
                          <input
                            className="form-control form-control-sm"
                            placeholder="Override note (optional)"
                            value={assessmentOverride[item.id || item._id]?.reviewNote || ""}
                            onChange={(e) => setAssessmentOverride((prev) => ({
                              ...prev,
                              [item.id || item._id]: {
                                ...(prev[item.id || item._id] || {}),
                                score: prev[item.id || item._id]?.score ?? item.score ?? "",
                                reviewNote: e.target.value
                              }
                            }))}
                          />
                        </div>
                      </td>
                    </tr>
                      );
                    })()
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (type === "levels") {
      const items = pending.levelCompletions || [];
      return items.length === 0 ? (
        <p className="text-muted text-center py-4">No automatic level credit records yet.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>Student</th>
                <th>Points</th>
                <th>Remark</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div className="fw-semibold">{item.student?.name || "Student"}</div>
                    <div className="small text-muted">{item.student?.email}</div>
                  </td>
                  <td><span className="badge bg-success">+{item.points}</span></td>
                  <td className="small">{item.remarks}</td>
                  <td className="small text-muted">{new Date(item.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (type === "faculty") {
      return facultyInsights.length === 0 ? (
        <p className="text-muted text-center py-4">No faculty data found yet.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead className="table-light">
              <tr>
                <th>Faculty</th>
                <th>Questions Added</th>
                <th>Skills Added</th>
                <th>Latest Question</th>
                <th>Latest Skill</th>
              </tr>
            </thead>
            <tbody>
              {facultyInsights.map((item) => (
                <tr key={item.facultyId}>
                  <td>
                    <div className="fw-semibold">{item.name}</div>
                    <div className="small text-muted">{item.email}</div>
                  </td>
                  <td><span className="badge bg-primary">{item.questionsAdded}</span></td>
                  <td><span className="badge bg-info text-dark">{item.skillsAdded}</span></td>
                  <td className="small text-muted">{item.latestQuestionAt ? new Date(item.latestQuestionAt).toLocaleString() : "-"}</td>
                  <td className="small text-muted">{item.latestSkillAt ? new Date(item.latestSkillAt).toLocaleString() : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (type === "catalog") {
      return (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Publish Opportunity</h6>
                <form onSubmit={createOpportunity}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Type</label>
                    <select className="form-select" value={opportunityForm.type} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, type: e.target.value }))}>
                      <option value="certification">Certification</option>
                      <option value="internship">Internship</option>
                      <option value="competition">Competition</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Title</label>
                    <input className="form-control" value={opportunityForm.title} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, title: e.target.value }))} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Provider / Company / Organizer</label>
                    <input className="form-control" value={opportunityForm.providerName} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, providerName: e.target.value }))} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Description</label>
                    <textarea className="form-control" rows={3} value={opportunityForm.description} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, description: e.target.value }))} />
                  </div>
                  {opportunityForm.type === "certification" && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Level</label>
                      <select className="form-select" value={opportunityForm.level} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, level: e.target.value }))}>
                        <option value="basic">Basic</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                  )}
                  {opportunityForm.type === "internship" && (
                    <div className="mb-3">
                      <label className="form-label fw-semibold">Duration</label>
                      <input className="form-control" value={opportunityForm.duration} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, duration: e.target.value }))} placeholder="e.g. 8 weeks" />
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Registration / Details URL</label>
                    <input className="form-control" type="url" value={opportunityForm.registrationUrl} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, registrationUrl: e.target.value }))} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Deactivate After</label>
                    <input className="form-control" type="datetime-local" value={opportunityForm.expiresAt} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, expiresAt: e.target.value }))} />
                    <small className="text-muted">After this time, students will no longer see this opportunity.</small>
                  </div>
                  <div className="mb-4">
                    <label className="form-label fw-semibold">Default Credit Points</label>
                    <input className="form-control" type="number" min={0} value={opportunityForm.defaultCreditPoints} onChange={(e) => setOpportunityForm((prev) => ({ ...prev, defaultCreditPoints: e.target.value }))} />
                  </div>
                  <button type="submit" className="btn btn-ll w-100" disabled={savingOpportunity}>
                    {savingOpportunity && <span className="spinner-border spinner-border-sm me-2" />}
                    Publish Opportunity
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Published Opportunities ({opportunities.length})</h6>
                <div className="d-flex flex-column gap-3">
                  {opportunities.length === 0 ? (
                    <p className="text-muted mb-0">No opportunities published yet.</p>
                  ) : opportunities.map((item) => (
                    <div key={item._id} className="border rounded-3 p-3">
                      <div className="d-flex justify-content-between align-items-start gap-3">
                        <div>
                          <div className="d-flex gap-2 align-items-center mb-1">
                            <h6 className="fw-bold mb-0">{item.title}</h6>
                            <span className={`badge ${item.isActive ? "bg-success" : "bg-secondary"}`}>{item.isActive ? "Active" : "Inactive"}</span>
                            <span className="badge bg-light text-dark text-capitalize">{item.type}</span>
                          </div>
                          <p className="small text-muted mb-1">{item.providerName}</p>
                          {item.description && <p className="small mb-1">{item.description}</p>}
                          <div className="small text-muted">
                            Default Credits: {item.defaultCreditPoints || 0}
                            {item.duration ? ` | Duration: ${item.duration}` : ""}
                            {item.level ? ` | Level: ${item.level}` : ""}
                            {item.expiresAt ? ` | Expires: ${new Date(item.expiresAt).toLocaleString()}` : ""}
                          </div>
                        </div>
                        <button className="btn btn-sm btn-outline-secondary" onClick={() => toggleOpportunity(item)}>
                          {item.isActive ? "Disable" : "Activate"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const items = pending[type] || [];
    if (items.length === 0) {
      return <p className="text-muted text-center py-4">No pending {type} to review.</p>;
    }
    return (
      <div className="row g-3">
        {items.map((item) => (
          <div key={item._id} className="col-12 col-md-6 col-xl-4">
            <div className="card h-100 border-0 shadow-sm">
              <div className="card-body">
                <h6 className="fw-bold mb-1">{item.student?.name || "Student"}</h6>
                <p className="text-muted small mb-2">{item.student?.email}</p>

                {type === "certifications" && (
                  <ul className="list-unstyled small mb-2">
                    <li><strong>Certificate:</strong> {item.certificateTitle}</li>
                    <li><strong>Platform:</strong> {item.platformName}</li>
                    <li><strong>Level:</strong> {item.level}</li>
                    <li>
                      <strong>Status:</strong>{" "}
                      <span className={`badge ${item.status === "approved" ? "bg-success" : item.status === "rejected" ? "bg-danger" : "bg-warning text-dark"}`}>
                        {item.status || "pending"}
                      </span>
                    </li>
                    {item.proofFileUrl && (
                      <li>
                        <a href={item.proofFileUrl} target="_blank" rel="noreferrer">View Proof ↗</a>
                      </li>
                    )}
                  </ul>
                )}

                {type === "internships" && (
                  <ul className="list-unstyled small mb-2">
                    <li><strong>Internship:</strong> {item.internshipTitle}</li>
                    <li><strong>Company:</strong> {item.companyName}</li>
                    <li><strong>Duration:</strong> {item.duration}</li>
                    {item.proofFileUrl && (
                      <li><a href={item.proofFileUrl} target="_blank" rel="noreferrer">View Proof ↗</a></li>
                    )}
                  </ul>
                )}

                {type === "competitions" && (
                  <ul className="list-unstyled small mb-2">
                    <li><strong>Competition:</strong> {item.competitionTitle}</li>
                    <li><strong>Organizer:</strong> {item.organizerName}</li>
                    {item.achievementNote && <li><strong>Note:</strong> {item.achievementNote}</li>}
                    {item.proofFileUrl && (
                      <li><a href={item.proofFileUrl} target="_blank" rel="noreferrer">View Proof ↗</a></li>
                    )}
                  </ul>
                )}

                {type === "projects" && (
                  <ul className="list-unstyled small mb-2">
                    <li><strong>Title:</strong> {item.projectTitle}</li>
                    <li><strong>Skill:</strong> {item.skillType}</li>
                    <div className="d-flex gap-2 flex-wrap mt-1">
                      {item.githubRepoLink && <a href={item.githubRepoLink} target="_blank" rel="noreferrer" className="btn btn-outline-secondary btn-sm">GitHub ↗</a>}
                      {item.liveProjectLink && <a href={item.liveProjectLink} target="_blank" rel="noreferrer" className="btn btn-outline-secondary btn-sm">Live ↗</a>}
                      {item.screenshotProofUrl && <a href={item.screenshotProofUrl} target="_blank" rel="noreferrer" className="btn btn-outline-secondary btn-sm">Screenshot ↗</a>}
                    </div>
                  </ul>
                )}

                {(type !== "certifications" || item.status === "pending") ? (
                  <div className="d-flex gap-2 mt-2">
                    <button
                      className="btn btn-sm btn-success flex-fill"
                      onClick={() => review(type === "competitions" ? "competition" : type.slice(0, -1), item._id, "approve")}
                    >
                      ✓ Approve
                    </button>
                    <button
                      className="btn btn-sm btn-outline-danger flex-fill"
                      onClick={() => review(type === "competitions" ? "competition" : type.slice(0, -1), item._id, "reject")}
                    >
                      ✗ Reject
                    </button>
                  </div>
                ) : (
                  <div className="small text-muted mt-2">Already reviewed</div>
                )}

                {(["certifications", "internships", "competitions", "projects"].includes(type)) && (
                  <div className="border rounded-2 p-2 mt-2" style={{ minWidth: 220 }}>
                    <div className="small fw-semibold mb-1">Edit Credit Points</div>
                    <div className="d-flex gap-2 mb-2">
                      <input
                        type="number"
                        min={0}
                        className="form-control form-control-sm"
                        placeholder="Points"
                        value={submissionCreditDraft[`${type === "competitions" ? "competition" : type.slice(0, -1)}:${item._id}`]?.creditPoints ?? item.creditsAssigned ?? 0}
                        onChange={(e) => {
                          const submissionType = type === "competitions" ? "competition" : type.slice(0, -1);
                          const key = `${submissionType}:${item._id}`;
                          setSubmissionCreditDraft((prev) => ({
                            ...prev,
                            [key]: {
                              ...(prev[key] || {}),
                              creditPoints: e.target.value
                            }
                          }));
                        }}
                      />
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => saveSubmissionCredits(type === "competitions" ? "competition" : type.slice(0, -1), item._id)}
                      >
                        Save
                      </button>
                    </div>
                    <input
                      className="form-control form-control-sm"
                      placeholder="Note (optional)"
                      value={submissionCreditDraft[`${type === "competitions" ? "competition" : type.slice(0, -1)}:${item._id}`]?.reviewNotes || ""}
                      onChange={(e) => {
                        const submissionType = type === "competitions" ? "competition" : type.slice(0, -1);
                        const key = `${submissionType}:${item._id}`;
                        setSubmissionCreditDraft((prev) => ({
                          ...prev,
                          [key]: {
                            ...(prev[key] || {}),
                            creditPoints: prev[key]?.creditPoints ?? item.creditsAssigned ?? 0,
                            reviewNotes: e.target.value
                          }
                        }));
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <DashboardLayout title="Credits Team Dashboard" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {message && <div className="alert alert-success mb-3">{message}</div>}

      {/* Summary row */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="ll-stat-card" style={{ borderLeftColor: "#c48a3a" }}>
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <p className="stat-label">Pending Reviews</p>
                <h3 className="stat-value">{totalPending}</h3>
                <p className="stat-sub">Across all categories</p>
              </div>
              <span style={{ fontSize: "2rem" }}>📋</span>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="ll-stat-card" style={{ borderLeftColor: "var(--ll-primary)" }}>
            <p className="stat-label">Credits Per Approval</p>
            <div className="d-flex align-items-center gap-2 mt-1">
              <input
                type="number"
                className="form-control form-control-sm"
                style={{ maxWidth: 100 }}
                value={creditPoints}
                onChange={(e) => setCreditPoints(e.target.value)}
                min={0}
              />
              <span className="stat-sub">pts (0 = auto)</span>
            </div>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="ll-stat-card" style={{ borderLeftColor: "#2f855a" }}>
            <p className="stat-label">Active Students</p>
            <h3 className="stat-value">{studentCreditsData.length}</h3>
            <p className="stat-sub">Total enrolled</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4" style={{ overflowX: "auto" }}>
        {TABS.map(({ key, label, icon }) => (
          <li key={key} className="nav-item">
            <button
              className={`nav-link${activeTab === key ? " active" : ""}`}
              onClick={() => setActiveTab(key)}
              style={{ whiteSpace: "nowrap" }}
            >
              {icon} {label}
              {getPendingCount(key) > 0 && (
                <span className="badge bg-danger ms-2">{getPendingCount(key)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {renderCards(activeTab)}

      <EditStudentModal
        student={selectedStudentForEdit}
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedStudentForEdit(null);
        }}
        onSave={handleSaveStudent}
      />
    </DashboardLayout>
  );
};

export default CreditsTeamDashboard;
