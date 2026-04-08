import { useEffect, useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { creditsService } from "../services/creditsService";

const navItems = [
  { label: "Credits Dashboard", path: "/credits/dashboard" },
  { label: "Leaderboard", path: "/leaderboard" }
];

const TABS = [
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
  const [activeTab, setActiveTab] = useState("certifications");
  const [pending, setPending] = useState({ certifications: [], internships: [], competitions: [], projects: [], levelCompletions: [] });
  const [analytics, setAnalytics] = useState(null);
  const [facultyInsights, setFacultyInsights] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [opportunityForm, setOpportunityForm] = useState(defaultOpportunityForm);
  const [creditPoints, setCreditPoints] = useState("0");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savingOpportunity, setSavingOpportunity] = useState(false);

  const showMsg = (msg, isErr = false) => {
    if (isErr) { setError(msg); setMessage(""); }
    else { setMessage(msg); setError(""); }
    setTimeout(() => { setMessage(""); setError(""); }, 4000);
  };

  const fetchData = async () => {
    try {
      const [penRes, analyticsRes, facultyRes, oppRes] = await Promise.all([
        creditsService.getPendingSubmissions(),
        creditsService.getAnalytics(),
        creditsService.getFacultyInsights(),
        creditsService.getOpportunities()
      ]);
      setPending(penRes.data || { certifications: [], internships: [], competitions: [], projects: [], levelCompletions: [] });
      setAnalytics(analyticsRes.data || null);
      setFacultyInsights(facultyRes?.data || []);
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
    (pending.certifications?.length || 0) +
    (pending.internships?.length || 0) +
    (pending.competitions?.length || 0) +
    (pending.projects?.length || 0);

  const renderCards = (type) => {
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
            <p className="stat-label">Credit Transactions</p>
            <h3 className="stat-value">{Array.isArray(analytics) ? analytics.length : 0}</h3>
            <p className="stat-sub">All time records</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        {TABS.map(({ key, label, icon }) => (
          <li key={key} className="nav-item">
            <button
              className={`nav-link${activeTab === key ? " active" : ""}`}
              onClick={() => setActiveTab(key)}
            >
              {icon} {label}
              {Array.isArray(pending[key]) && pending[key]?.length > 0 && (
                <span className="badge bg-danger ms-2">{pending[key].length}</span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {renderCards(activeTab)}
    </DashboardLayout>
  );
};

export default CreditsTeamDashboard;
