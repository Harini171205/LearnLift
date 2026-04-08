import { useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import StatCard from "../components/common/StatCard";
import StudentDetailsModal from "../components/StudentDetailsModal";
import { useAuth } from "../context/AuthContext";
import { useApiData } from "../hooks/useApiData";
import { facultyService } from "../services/facultyService";

const navItems = [
  { label: "Dashboard", path: "/faculty/dashboard" },
  { label: "Question Bank", path: "/faculty/questions" },
  { label: "Leaderboard", path: "/leaderboard" }
];

const FacultyDashboard = () => {
  const { user } = useAuth();
  const { data, loading, error } = useApiData(() => facultyService.getStudentProgress(), [user?.email]);
  const {
    data: belowAveragePayload,
    loading: belowAverageLoading,
    error: belowAverageError,
    setData: setBelowAveragePayload
  } = useApiData(() => facultyService.getBelowAverageStudents(), [user?.email]);

  const [successMessage, setSuccessMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [isStudentDetailsOpen, setIsStudentDetailsOpen] = useState(false);
  const [notifyLoadingByStudent, setNotifyLoadingByStudent] = useState({});

  const students = data?.students || [];
  const recentAttempts = data?.recentAttempts || [];
  const assessmentLeaderboard = data?.assessmentLeaderboard || [];
  const passedAttempts = recentAttempts.filter((item) => item.passed).length;
  const overallAverageScore = Number(belowAveragePayload?.meta?.overallAverageScore || 0);
  const belowAverageStudents = Array.isArray(belowAveragePayload?.data) ? belowAveragePayload.data : [];

  const openStudentDetails = (studentId) => {
    setSelectedStudentId(studentId);
    setIsStudentDetailsOpen(true);
  };

  const runStudentSearch = async (query) => {
    const normalized = String(query || "").trim();
    setSearchQuery(normalized);

    if (!normalized) {
      setSearchResults([]);
      return;
    }

    try {
      setSearchLoading(true);
      const response = await facultyService.searchStudents(normalized);
      setSearchResults(Array.isArray(response?.data) ? response.data : []);
    } catch (_) {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const notifyStudent = async (student) => {
    try {
      setNotifyLoadingByStudent((prev) => ({ ...prev, [student.id]: true }));
      await facultyService.notifyStudent({ studentId: student.id });

      setSuccessMessage(`Notification sent to ${student.name}`);
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setSuccessMessage(err.message || "Unable to send notification");
      setTimeout(() => setSuccessMessage(""), 3000);
    } finally {
      setNotifyLoadingByStudent((prev) => ({ ...prev, [student.id]: false }));
    }
  };

  const removeNotifiedFromList = (studentId) => {
    setBelowAveragePayload((prev) => {
      if (!prev || !Array.isArray(prev.data)) return prev;
      return {
        ...prev,
        data: prev.data.filter((student) => student.id !== studentId)
      };
    });
  };

  return (
    <DashboardLayout title="Faculty Dashboard" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {belowAverageError && <div className="alert alert-danger mb-3">{belowAverageError}</div>}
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

      <div className="card ll-chart-card mb-4">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h6 className="card-title fw-bold mb-0">Student Search</h6>
            <span className="badge bg-light text-dark">Search by name or register number</span>
          </div>
          <div className="row g-2 mb-3">
            <div className="col-12 col-md-8">
              <input
                className="form-control"
                placeholder="e.g. Arjun or 23CSE102"
                value={searchQuery}
                onChange={(event) => runStudentSearch(event.target.value)}
              />
            </div>
            <div className="col-12 col-md-4 text-md-end">
              {searchLoading ? <span className="text-muted small">Searching...</span> : null}
            </div>
          </div>

          {searchQuery && searchResults.length === 0 && !searchLoading ? (
            <p className="text-muted mb-0">No students found.</p>
          ) : null}

          {searchResults.length > 0 ? (
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Register No</th>
                    <th>Department</th>
                    <th>Average Score</th>
                    <th>Credit Points</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((student) => (
                    <tr key={student.id}>
                      <td className="fw-semibold">{student.name}</td>
                      <td>{student.registerNumber || "N/A"}</td>
                      <td>{student.department || "N/A"}</td>
                      <td>{Number(student.averageScore || 0).toFixed(2)}%</td>
                      <td>{student.totalCredits || 0}</td>
                      <td>
                        <button className="btn btn-sm btn-outline-primary" onClick={() => openStudentDetails(student.id)}>
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </div>

      <div className="card ll-chart-card mb-4">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="card-title fw-bold mb-0">Below Average Students</h6>
            <span className="badge bg-warning text-dark">System Average: {overallAverageScore.toFixed(2)}%</span>
          </div>

          {belowAverageLoading ? (
            <div className="text-muted small">Loading below-average students...</div>
          ) : belowAverageStudents.length === 0 ? (
            <p className="text-muted mb-0">No below-average students found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Department</th>
                    <th>Average Score</th>
                    <th>Credit Points</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {belowAverageStudents.map((student) => (
                    <tr key={student.id} className="table-danger">
                      <td className="fw-semibold">{student.name}</td>
                      <td>{student.department}</td>
                      <td>{Number(student.averageScore || 0).toFixed(2)}%</td>
                      <td>{student.totalCredits || 0}</td>
                      <td>
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => openStudentDetails(student.id)}
                          >
                            View Details
                          </button>
                          <button
                            className="btn btn-sm btn-warning"
                            disabled={Boolean(notifyLoadingByStudent[student.id])}
                            onClick={async () => {
                              await notifyStudent(student);
                              removeNotifiedFromList(student.id);
                            }}
                          >
                            {notifyLoadingByStudent[student.id] ? "Sending..." : "Notify"}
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
                    </tr>
                  </thead>
                  <tbody>
                    {recentAttempts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center text-muted py-4">No assessment attempts yet.</td>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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

      <StudentDetailsModal
        studentId={selectedStudentId}
        onClose={() => setIsStudentDetailsOpen(false)}
        isOpen={isStudentDetailsOpen}
        fetchFunction={facultyService.getStudentFullDetails}
      />

    </DashboardLayout>
  );
};

export default FacultyDashboard;
