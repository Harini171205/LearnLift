import { useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import StatCard from "../components/common/StatCard";
import { useAuth } from "../context/AuthContext";
import { useApiData } from "../hooks/useApiData";
import { facultyService } from "../services/facultyService";

const navItems = [
  { label: "Dashboard", path: "/faculty/dashboard" },
  { label: "Question Bank", path: "/faculty/questions" }
];

const FacultyDashboard = () => {
  const { user } = useAuth();
  const { data, loading, error, setData, setError } = useApiData(() => facultyService.getStudentProgress(), [user?.email]);
  const [overrideTarget, setOverrideTarget] = useState(null);
  const [overrideForm, setOverrideForm] = useState({ score: "", creditsAwarded: "", reviewNote: "" });
  const [savingOverride, setSavingOverride] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const students = data?.students || [];
  const recentAttempts = data?.recentAttempts || [];
  const assessmentLeaderboard = data?.assessmentLeaderboard || [];
  const overrideAudit = data?.overrideAudit || [];
  const passedAttempts = recentAttempts.filter((item) => item.passed).length;

  const refreshProgress = async () => {
    try {
      const response = await facultyService.getStudentProgress();
      setData(response.data || {});
    } catch (err) {
      setError(err.message || "Failed to refresh student progress");
    }
  };

  const beginOverride = (attempt) => {
    setOverrideTarget(attempt);
    setOverrideForm({
      score: String(attempt.score ?? 0),
      creditsAwarded: String(attempt.creditsAwarded ?? 0),
      reviewNote: ""
    });
  };

  const applyOverride = async (e) => {
    e.preventDefault();
    if (!overrideTarget?._id) return;

    try {
      setSavingOverride(true);
      setSuccessMessage("");
      setError("");
      const payload = {
        score: Number(overrideForm.score),
        creditsAwarded: Number(overrideForm.creditsAwarded)
      };
      if (overrideForm.reviewNote.trim()) {
        payload.reviewNote = overrideForm.reviewNote.trim();
      }
      await facultyService.overrideAttempt(overrideTarget._id, payload);
      await refreshProgress();
      setSuccessMessage("Attempt override saved successfully.");
      setOverrideTarget(null);
    } catch (err) {
      setError(err.message || "Failed to apply attempt override");
    } finally {
      setSavingOverride(false);
    }
  };

  return (
    <DashboardLayout title="Faculty Dashboard" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {successMessage && <div className="alert alert-success mb-3">{successMessage}</div>}

      {loading && (
        <div className="progress mb-3" style={{ height: "4px" }}>
          <div className="progress-bar progress-bar-striped progress-bar-animated w-100" />
        </div>
      )}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <StatCard title="Tracked Students" value={students.length} subtitle="Students with skill selections" accentColor="var(--ll-primary)" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard title="Assessment Attempts" value={recentAttempts.length} subtitle="Latest 200 attempts" accentColor="#2f855a" />
        </div>
        <div className="col-12 col-md-4">
          <StatCard title="Passed Attempts" value={passedAttempts} subtitle="80%+ cleared attempts" accentColor="#c48a3a" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-7">
          <div className="card ll-chart-card h-100">
            <div className="card-body">
              <h6 className="card-title fw-bold mb-3">Assessment Activity</h6>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Student</th>
                      <th>Skill</th>
                      <th>Level</th>
                      <th>Attempt</th>
                      <th>Score</th>
                      <th>Credits</th>
                      <th>Time</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAttempts.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center text-muted py-4">No assessment attempts yet.</td>
                      </tr>
                    ) : recentAttempts.map((attempt) => (
                      <tr key={attempt._id}>
                        <td>
                          <div className="fw-semibold">{attempt.student?.name || "—"}</div>
                          <div className="small text-muted">{attempt.student?.email || ""}</div>
                        </td>
                        <td>{attempt.assessment?.skill?.name || "—"}</td>
                        <td><span className="badge bg-secondary">L{attempt.levelCompleted}</span></td>
                        <td>#{attempt.attemptNumber}</td>
                        <td className="fw-semibold">{attempt.score}%</td>
                        <td className="fw-semibold">{attempt.creditsAwarded || 0}</td>
                        <td>{Math.max(1, Math.round((attempt.timeTakenInSeconds || 0) / 60))} min</td>
                        <td>
                          <span className={`badge ${attempt.passed ? "bg-success" : "bg-danger"}`}>
                            {attempt.passed ? "Passed" : "Failed"}
                          </span>
                        </td>
                        <td>
                          <button className="btn btn-sm btn-outline-primary" onClick={() => beginOverride(attempt)}>
                            Override
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {overrideTarget && (
                <form className="border rounded-3 p-3 mt-3" onSubmit={applyOverride}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="fw-bold mb-0">Attempt Override Panel</h6>
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setOverrideTarget(null)}>
                      Close
                    </button>
                  </div>
                  <p className="small text-muted mb-3">
                    {overrideTarget.student?.name || "Student"} | {overrideTarget.assessment?.skill?.name || "Skill"} | Attempt #{overrideTarget.attemptNumber}
                  </p>
                  <div className="row g-2 mb-3">
                    <div className="col-md-4">
                      <label className="form-label">Corrected Score (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        className="form-control"
                        value={overrideForm.score}
                        onChange={(e) => setOverrideForm((prev) => ({ ...prev, score: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Corrected Credits</label>
                      <input
                        type="number"
                        min={0}
                        className="form-control"
                        value={overrideForm.creditsAwarded}
                        onChange={(e) => setOverrideForm((prev) => ({ ...prev, creditsAwarded: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Reason / Note</label>
                      <input
                        className="form-control"
                        value={overrideForm.reviewNote}
                        onChange={(e) => setOverrideForm((prev) => ({ ...prev, reviewNote: e.target.value }))}
                        placeholder="Re-evaluation correction"
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-ll" disabled={savingOverride}>
                    {savingOverride ? <span className="spinner-border spinner-border-sm me-2" /> : null}
                    Save Override
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-5">
          <div className="card ll-chart-card h-100">
            <div className="card-body">
              <h6 className="card-title fw-bold mb-3">Faculty Leaderboard</h6>
              <p className="text-muted small mb-3">
                Ranked by the sum of each student&apos;s best score within the first 3 attempts of every skill.
              </p>
              <div className="table-responsive">
                <table className="table table-sm align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>#</th>
                      <th>Student</th>
                      <th>Skills</th>
                      <th>Total</th>
                      <th>Average</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessmentLeaderboard.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted py-4">No leaderboard data yet.</td>
                      </tr>
                    ) : assessmentLeaderboard.map((entry, index) => (
                      <tr key={entry._id}>
                        <td className="fw-bold">{index + 1}</td>
                        <td>
                          <div className="fw-semibold">{entry.name}</div>
                          <div className="small text-muted">{entry.email}</div>
                        </td>
                        <td>{entry.skillsCounted}</td>
                        <td className="fw-semibold">{entry.totalBestScore}</td>
                        <td>{entry.averageBestScore}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card ll-chart-card mt-4">
        <div className="card-body">
          <h6 className="fw-bold mb-3">Attempt Override Audit</h6>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>When</th>
                  <th>Student</th>
                  <th>Skill</th>
                  <th>Attempt</th>
                  <th>Score (Before to After)</th>
                  <th>Credits (Before to After)</th>
                  <th>Updated By</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {overrideAudit.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-muted py-4">No override records yet.</td>
                  </tr>
                ) : overrideAudit.map((entry, index) => (
                  <tr key={`${entry.attemptId}-${index}`}>
                    <td>{entry.overriddenAt ? new Date(entry.overriddenAt).toLocaleString() : "-"}</td>
                    <td>
                      <div className="fw-semibold">{entry.studentName}</div>
                      <div className="small text-muted">{entry.studentEmail}</div>
                    </td>
                    <td>{entry.skillName} (L{entry.level})</td>
                    <td>#{entry.attemptNumber}</td>
                    <td>{entry.previousScore}% to {entry.newScore}%</td>
                    <td>{entry.previousCredits} to {entry.newCredits}</td>
                    <td>
                      <div className="fw-semibold">{entry.overriddenByName}</div>
                      <div className="small text-muted">{entry.overriddenByEmail}</div>
                    </td>
                    <td>{entry.reviewNote || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default FacultyDashboard;
