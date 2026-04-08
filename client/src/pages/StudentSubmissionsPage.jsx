import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard", path: "/student/dashboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments", path: "/student/assessments" },
  { label: "Submissions", path: "/student/submissions" },
  { label: "History", path: "/student/history" }
];

const TABS = [
  { key: "certification", label: "Certification" },
  { key: "internship", label: "Internship" },
  { key: "competition", label: "Competition" },
  { key: "project", label: "Project" }
];

const StudentSubmissionsPage = () => {
  const [activeTab, setActiveTab] = useState("certification");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [certificationOptions, setCertificationOptions] = useState([]);
  const [internshipOptions, setInternshipOptions] = useState([]);
  const [competitionOptions, setCompetitionOptions] = useState([]);

  const [certificationForm, setCertificationForm] = useState({ opportunityId: "", proofFileUrl: "" });
  const [internshipForm, setInternshipForm] = useState({ opportunityId: "", proofFileUrl: "" });
  const [competitionForm, setCompetitionForm] = useState({ opportunityId: "", proofFileUrl: "", achievementNote: "" });
  const [projectForm, setProjectForm] = useState({
    projectTitle: "",
    skillType: "web_development",
    githubRepoLink: "",
    liveProjectLink: "",
    screenshotProofUrl: ""
  });

  const [saving, setSaving] = useState({ certification: false, internship: false, competition: false, project: false });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [certificationRes, internshipRes, competitionRes] = await Promise.all([
          studentService.getOpportunities("certification"),
          studentService.getOpportunities("internship"),
          studentService.getOpportunities("competition")
        ]);

        const certs = certificationRes.data || [];
        const internships = internshipRes.data || [];
        const competitions = competitionRes.data || [];

        setCertificationOptions(certs);
        setInternshipOptions(internships);
        setCompetitionOptions(competitions);

        setCertificationForm((prev) => ({ ...prev, opportunityId: prev.opportunityId || certs[0]?._id || "" }));
        setInternshipForm((prev) => ({ ...prev, opportunityId: prev.opportunityId || internships[0]?._id || "" }));
        setCompetitionForm((prev) => ({ ...prev, opportunityId: prev.opportunityId || competitions[0]?._id || "" }));
      } catch (err) {
        setError(err.message || "Failed to load opportunities");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const selectedCertification = useMemo(
    () => certificationOptions.find((item) => item._id === certificationForm.opportunityId),
    [certificationOptions, certificationForm.opportunityId]
  );
  const selectedInternship = useMemo(
    () => internshipOptions.find((item) => item._id === internshipForm.opportunityId),
    [internshipOptions, internshipForm.opportunityId]
  );
  const selectedCompetition = useMemo(
    () => competitionOptions.find((item) => item._id === competitionForm.opportunityId),
    [competitionOptions, competitionForm.opportunityId]
  );

  const notify = (msg, isError = false) => {
    if (isError) {
      setError(msg);
      setMessage("");
      return;
    }
    setMessage(msg);
    setError("");
  };

  const submitCertification = async (e) => {
    e.preventDefault();
    try {
      setSaving((prev) => ({ ...prev, certification: true }));
      await studentService.submitCertification(certificationForm);
      setCertificationForm((prev) => ({ ...prev, proofFileUrl: "" }));
      notify("Certification submitted for approval.");
    } catch (err) {
      notify(err.message || "Failed to submit certification", true);
    } finally {
      setSaving((prev) => ({ ...prev, certification: false }));
    }
  };

  const submitInternship = async (e) => {
    e.preventDefault();
    try {
      setSaving((prev) => ({ ...prev, internship: true }));
      await studentService.submitInternship(internshipForm);
      setInternshipForm((prev) => ({ ...prev, proofFileUrl: "" }));
      notify("Internship submitted for approval.");
    } catch (err) {
      notify(err.message || "Failed to submit internship", true);
    } finally {
      setSaving((prev) => ({ ...prev, internship: false }));
    }
  };

  const submitCompetition = async (e) => {
    e.preventDefault();
    try {
      setSaving((prev) => ({ ...prev, competition: true }));
      const payload = {
        opportunityId: competitionForm.opportunityId,
        proofFileUrl: competitionForm.proofFileUrl
      };
      if (competitionForm.achievementNote.trim()) {
        payload.achievementNote = competitionForm.achievementNote.trim();
      }
      await studentService.submitCompetition(payload);
      setCompetitionForm((prev) => ({ ...prev, proofFileUrl: "", achievementNote: "" }));
      notify("Competition submission sent for approval.");
    } catch (err) {
      notify(err.message || "Failed to submit competition", true);
    } finally {
      setSaving((prev) => ({ ...prev, competition: false }));
    }
  };

  const submitProject = async (e) => {
    e.preventDefault();
    try {
      setSaving((prev) => ({ ...prev, project: true }));
      const payload = {
        projectTitle: projectForm.projectTitle,
        skillType: projectForm.skillType,
        githubRepoLink: projectForm.githubRepoLink
      };
      if (projectForm.liveProjectLink.trim()) payload.liveProjectLink = projectForm.liveProjectLink.trim();
      if (projectForm.screenshotProofUrl.trim()) payload.screenshotProofUrl = projectForm.screenshotProofUrl.trim();

      await studentService.submitProject(payload);
      setProjectForm({
        projectTitle: "",
        skillType: "web_development",
        githubRepoLink: "",
        liveProjectLink: "",
        screenshotProofUrl: ""
      });
      notify("Project submission sent for approval.");
    } catch (err) {
      notify(err.message || "Failed to submit project", true);
    } finally {
      setSaving((prev) => ({ ...prev, project: false }));
    }
  };

  return (
    <DashboardLayout title="Student Submissions" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {message && <div className="alert alert-success mb-3">{message}</div>}

      <ul className="nav nav-tabs mb-4">
        {TABS.map((tab) => (
          <li key={tab.key} className="nav-item">
            <button className={`nav-link${activeTab === tab.key ? " active" : ""}`} onClick={() => setActiveTab(tab.key)}>
              {tab.label}
            </button>
          </li>
        ))}
      </ul>

      {loading ? (
        <div className="text-center py-4"><div className="spinner-border text-primary" role="status" aria-hidden="true" /></div>
      ) : (
        <div className="card-section">
          {activeTab === "certification" && (
            <form onSubmit={submitCertification}>
              <h5 className="fw-bold mb-3">Certification Submission</h5>
              {certificationOptions.length === 0 ? (
                <div className="alert alert-warning">No certification opportunities are available right now.</div>
              ) : (
                <>
                  <div className="mb-3">
                    <label className="form-label">Select Certification</label>
                    <select className="form-select" value={certificationForm.opportunityId} onChange={(e) => setCertificationForm((prev) => ({ ...prev, opportunityId: e.target.value }))} required>
                      {certificationOptions.map((item) => (
                        <option key={item._id} value={item._id}>{item.title} | {item.providerName}</option>
                      ))}
                    </select>
                  </div>
                  {selectedCertification && (
                    <div className="border rounded-3 p-3 mb-3" style={{ background: "#f8fbfb" }}>
                      <p className="fw-semibold mb-1">{selectedCertification.title}</p>
                      <p className="small text-muted mb-1">{selectedCertification.providerName}</p>
                      {selectedCertification.registrationUrl && <a href={selectedCertification.registrationUrl} target="_blank" rel="noreferrer" className="small">Open details ↗</a>}
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label">Proof URL</label>
                    <input className="form-control" type="url" value={certificationForm.proofFileUrl} onChange={(e) => setCertificationForm((prev) => ({ ...prev, proofFileUrl: e.target.value }))} required />
                  </div>
                  <button type="submit" className="btn btn-ll" disabled={saving.certification}>
                    {saving.certification ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                    Submit Certification
                  </button>
                </>
              )}
            </form>
          )}

          {activeTab === "internship" && (
            <form onSubmit={submitInternship}>
              <h5 className="fw-bold mb-3">Internship Submission</h5>
              {internshipOptions.length === 0 ? (
                <div className="alert alert-warning">No internship opportunities are available right now.</div>
              ) : (
                <>
                  <div className="mb-3">
                    <label className="form-label">Select Internship</label>
                    <select className="form-select" value={internshipForm.opportunityId} onChange={(e) => setInternshipForm((prev) => ({ ...prev, opportunityId: e.target.value }))} required>
                      {internshipOptions.map((item) => (
                        <option key={item._id} value={item._id}>{item.title} | {item.providerName}</option>
                      ))}
                    </select>
                  </div>
                  {selectedInternship && (
                    <div className="border rounded-3 p-3 mb-3" style={{ background: "#f8fbfb" }}>
                      <p className="fw-semibold mb-1">{selectedInternship.title}</p>
                      <p className="small text-muted mb-1">{selectedInternship.providerName}</p>
                      <p className="small mb-1">Duration: {selectedInternship.duration || "Not specified"}</p>
                      {selectedInternship.registrationUrl && <a href={selectedInternship.registrationUrl} target="_blank" rel="noreferrer" className="small">Open details ↗</a>}
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label">Proof URL</label>
                    <input className="form-control" type="url" value={internshipForm.proofFileUrl} onChange={(e) => setInternshipForm((prev) => ({ ...prev, proofFileUrl: e.target.value }))} required />
                  </div>
                  <button type="submit" className="btn btn-ll" disabled={saving.internship}>
                    {saving.internship ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                    Submit Internship
                  </button>
                </>
              )}
            </form>
          )}

          {activeTab === "competition" && (
            <form onSubmit={submitCompetition}>
              <h5 className="fw-bold mb-3">Competition Submission</h5>
              {competitionOptions.length === 0 ? (
                <div className="alert alert-warning">No competition opportunities are available right now.</div>
              ) : (
                <>
                  <div className="mb-3">
                    <label className="form-label">Select Competition</label>
                    <select className="form-select" value={competitionForm.opportunityId} onChange={(e) => setCompetitionForm((prev) => ({ ...prev, opportunityId: e.target.value }))} required>
                      {competitionOptions.map((item) => (
                        <option key={item._id} value={item._id}>{item.title} | {item.providerName}</option>
                      ))}
                    </select>
                  </div>
                  {selectedCompetition && (
                    <div className="border rounded-3 p-3 mb-3" style={{ background: "#f8fbfb" }}>
                      <p className="fw-semibold mb-1">{selectedCompetition.title}</p>
                      <p className="small text-muted mb-1">{selectedCompetition.providerName}</p>
                      {selectedCompetition.registrationUrl && <a href={selectedCompetition.registrationUrl} target="_blank" rel="noreferrer" className="small">Open details ↗</a>}
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label">Achievement Note (optional)</label>
                    <textarea className="form-control" rows={3} value={competitionForm.achievementNote} onChange={(e) => setCompetitionForm((prev) => ({ ...prev, achievementNote: e.target.value }))} />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Proof URL</label>
                    <input className="form-control" type="url" value={competitionForm.proofFileUrl} onChange={(e) => setCompetitionForm((prev) => ({ ...prev, proofFileUrl: e.target.value }))} required />
                  </div>
                  <button type="submit" className="btn btn-ll" disabled={saving.competition}>
                    {saving.competition ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                    Submit Competition
                  </button>
                </>
              )}
            </form>
          )}

          {activeTab === "project" && (
            <form onSubmit={submitProject}>
              <h5 className="fw-bold mb-3">Project Submission</h5>
              <div className="mb-3">
                <label className="form-label">Project Title</label>
                <input className="form-control" value={projectForm.projectTitle} onChange={(e) => setProjectForm((prev) => ({ ...prev, projectTitle: e.target.value }))} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Skill Type</label>
                <select className="form-select" value={projectForm.skillType} onChange={(e) => setProjectForm((prev) => ({ ...prev, skillType: e.target.value }))}>
                  <option value="web_development">Web Development</option>
                  <option value="cloud_computing">Cloud Computing</option>
                </select>
              </div>
              <div className="mb-3">
                <label className="form-label">GitHub Repository (required)</label>
                <input className="form-control" type="url" value={projectForm.githubRepoLink} onChange={(e) => setProjectForm((prev) => ({ ...prev, githubRepoLink: e.target.value }))} required />
              </div>
              <div className="mb-3">
                <label className="form-label">Live Link (optional)</label>
                <input className="form-control" type="url" value={projectForm.liveProjectLink} onChange={(e) => setProjectForm((prev) => ({ ...prev, liveProjectLink: e.target.value }))} />
              </div>
              <div className="mb-3">
                <label className="form-label">Screenshot Proof URL (optional)</label>
                <input className="form-control" type="url" value={projectForm.screenshotProofUrl} onChange={(e) => setProjectForm((prev) => ({ ...prev, screenshotProofUrl: e.target.value }))} />
              </div>
              <button type="submit" className="btn btn-ll" disabled={saving.project}>
                {saving.project ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                Submit Project
              </button>
            </form>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default StudentSubmissionsPage;
