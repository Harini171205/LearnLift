import { useEffect, useRef, useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard",      path: "/student/dashboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments",    path: "/student/assessments" },
  { label: "Submissions",    path: "/student/submissions" },
  { label: "History",        path: "/student/history" }
];

/** PHASE: list | quiz | result */
const AssessmentPage = () => {
  const { user } = useAuth();

  const [assessments, setAssessments]             = useState([]);
  const [loadingList, setLoadingList]             = useState(true);
  const [selectedAssessment, setSelectedAssessment] = useState(null);
  const [phase, setPhase]                         = useState("list"); // list | quiz | result
  const [answers, setAnswers]                     = useState({});
  const [code, setCode]                           = useState("");
  const [startTime, setStartTime]                 = useState(null);
  const [timeLeftSeconds, setTimeLeftSeconds]     = useState(0);
  const [result, setResult]                       = useState(null);
  const [submitting, setSubmitting]               = useState(false);
  const [error, setError]                         = useState("");
  const submittedRef                              = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await studentService.getAssessments("");
        setAssessments(res.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingList(false);
      }
    })();
  }, [user]);

  const startQuiz = (assessment) => {
    setSelectedAssessment(assessment);
    setAnswers({});
    setCode("");
    setResult(null);
    setStartTime(Date.now());
    setTimeLeftSeconds((assessment.timeLimitMinutes || 30) * 60);
    submittedRef.current = false;
    setPhase("quiz");
    document.documentElement.requestFullscreen?.().catch(() => null);
  };

  const selectAnswer = (qIdx, option) =>
    setAnswers((prev) => ({ ...prev, [qIdx]: option }));

  const submitQuiz = async () => {
    if (submittedRef.current) return;
    try {
      submittedRef.current = true;
      setSubmitting(true);
      setError("");
      const questions = selectedAssessment.questions || [];
      const timeTaken = Math.round((Date.now() - startTime) / 1000);

      const res = await studentService.submitAssessment({
        assessmentId: selectedAssessment._id,
        timeTakenInSeconds: timeTaken,
        metadata: {
          answers,
          code,
          questionIds: questions.map((question) => String(question._id))
        }
      });

      setResult(res.data);
      setPhase("result");
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => null);
      }
    } catch (err) {
      submittedRef.current = false;
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (phase !== "quiz") return undefined;

    const timerId = window.setInterval(() => {
      setTimeLeftSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [phase]);

  useEffect(() => {
    if (phase === "quiz" && timeLeftSeconds === 0 && !submitting && selectedAssessment) {
      submitQuiz();
    }
  }, [phase, timeLeftSeconds, submitting, selectedAssessment]);

  const isProgramming = selectedAssessment?.assessmentType === "programming";
  const questions     = (selectedAssessment?.questions || []).slice(0, selectedAssessment?.questionCount || 20);
  const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  // ---- LIST PHASE ----
  if (phase === "list") return (
    <DashboardLayout title="Assessments" navItems={navItems}>
      {error && <div className="alert alert-danger">{error}</div>}
      {loadingList && <div className="progress mb-3" style={{ height: 3 }}><div className="progress-bar progress-bar-animated w-100" /></div>}

      {!loadingList && assessments.length === 0 ? (
        <div className="card-section text-center py-5 text-muted">
          No assessments available yet. Ask your faculty to create assessments.
        </div>
      ) : (
        <div className="row g-3">
          {assessments.map((a) => (
            <div key={a._id} className="col-md-6 col-lg-4">
              <div className="ll-skill-card">
                <div className="d-flex justify-content-between mb-2">
                  <span
                    className="badge"
                    style={{
                      background: a.assessmentType === "programming"
                        ? "rgba(79,110,247,.15)" : "rgba(6,214,160,.15)",
                      color: a.assessmentType === "programming"
                        ? "var(--ll-primary)" : "var(--ll-success)",
                      padding: ".3rem .7rem", borderRadius: 20, fontSize: ".75rem"
                    }}
                  >
                    {a.assessmentType}
                  </span>
                  <span className="badge bg-secondary" style={{ fontSize: ".75rem" }}>L{a.level}</span>
                </div>
                <h6 className="fw-bold mb-1">{a.skill?.name || "Skill"}</h6>
                <p className="text-muted mb-2" style={{ fontSize: ".82rem" }}>
                  {a.questions?.length || 0} question{a.questions?.length !== 1 ? "s" : ""}
                </p>
                <p className="text-muted mb-3" style={{ fontSize: ".8rem" }}>
                  Pass mark: {a.passPercentage || 80}% &nbsp;|&nbsp; {a.timeLimitMinutes || 30} min &nbsp;|&nbsp; credits auto-awarded only once within the first 3 attempts
                </p>
                <button className="btn btn-ll btn-sm w-100" onClick={() => startQuiz(a)}>
                  Start Assessment
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );

  // ---- QUIZ PHASE ----
  if (phase === "quiz") return (
    <DashboardLayout title={`${selectedAssessment?.skill?.name} – Level ${selectedAssessment?.level}`} navItems={navItems}>
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="d-flex justify-content-between align-items-center mb-3">
        <button className="btn btn-sm btn-outline-secondary" onClick={() => setPhase("list")}>
          ← Back
        </button>
        <div className="d-flex align-items-center gap-3">
          <span className="text-muted" style={{ fontSize: ".85rem" }}>
            {Object.keys(answers).length} / {questions.length} answered
          </span>
          <span className={`badge ${timeLeftSeconds < 120 ? "bg-danger" : "bg-dark"}`} style={{ fontSize: ".9rem" }}>
            ⏱ {formatTime(timeLeftSeconds)}
          </span>
        </div>
      </div>

      <div className="alert alert-info d-flex justify-content-between align-items-center" style={{ fontSize: ".85rem" }}>
        <span>This test is running in full screen. Attempt count is recorded and the test auto-submits when time ends.</span>
        <span className="fw-semibold">Max questions: {selectedAssessment?.questionCount || 20}</span>
      </div>

      {questions.length === 0 ? (
        <div className="card-section text-center text-muted py-5">
          This assessment has no questions yet.
        </div>
      ) : isProgramming ? (
        /* Programming assessment */
        <div className="card-section">
          <h6 className="fw-bold mb-3">Programming Challenge</h6>
          {questions.map((q, idx) => (
            <div key={q._id} className="mb-3 p-3" style={{ background: "#f8f9fc", borderRadius: 8 }}>
              <p className="fw-semibold mb-1">{q.question}</p>
              {q.context && <pre className="text-muted" style={{ fontSize: ".8rem", background: "#eef0f7", padding: "8px", borderRadius: 6 }}>{q.context}</pre>}
            </div>
          ))}
          <label className="form-label fw-semibold mt-2">Your Solution</label>
          <textarea
            className="form-control font-monospace"
            rows={12}
            placeholder="Write your code here..."
            value={code}
            onChange={(e) => setCode(e.target.value)}
            style={{ fontSize: ".88rem" }}
          />
        </div>
      ) : (
        /* MCQ assessment */
        <div>
          {questions.map((q, idx) => (
            <div key={q._id} className="card-section mb-3">
              <p className="fw-semibold mb-3">
                <span className="badge me-2" style={{ background: "var(--ll-primary)", color: "#fff" }}>{idx + 1}</span>
                {q.question}
              </p>
              <div className="d-flex flex-column gap-2">
                {(q.options || []).map((opt, oIdx) => (
                  <label
                    key={oIdx}
                    className="d-flex align-items-center gap-2 p-2 rounded"
                    style={{
                      cursor: "pointer",
                      background: answers[idx] === opt ? "rgba(79,110,247,.1)" : "#f8f9fc",
                      border: answers[idx] === opt ? "1.5px solid var(--ll-primary)" : "1.5px solid transparent",
                      transition: "all .15s"
                    }}
                  >
                    <input
                      type="radio"
                      name={`q-${idx}`}
                      value={opt}
                      checked={answers[idx] === opt}
                      onChange={() => selectAnswer(idx, opt)}
                      className="form-check-input mt-0"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="d-flex justify-content-end mt-3">
        <button
          className="btn btn-ll px-4"
          onClick={submitQuiz}
          disabled={submitting || (!isProgramming && Object.keys(answers).length < questions.length)}
        >
          {submitting ? <span className="spinner-border spinner-border-sm me-1" /> : null}
          Submit Assessment
        </button>
      </div>
    </DashboardLayout>
  );

  // ---- RESULT PHASE ----
  return (
    <DashboardLayout title="Assessment Result" navItems={navItems}>
      <div className="card-section text-center py-5" style={{ maxWidth: 500, margin: "0 auto" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>
          {result?.passed ? "🎉" : "📚"}
        </div>
        <h4 className="fw-bold mb-1">
          {result?.passed ? "Congratulations!" : "Keep Practicing!"}
        </h4>
        <p className="text-muted mb-3">
          {result?.passed ? "You cleared this level and credits are awarded only on the first qualifying attempt within 3 tries." : "You need 80% to clear this level. Try again!"}
        </p>

        {/* Score circle */}
        <div
          className="mx-auto d-flex align-items-center justify-content-center fw-bold mb-3"
          style={{
            width: 100, height: 100, borderRadius: "50%",
            background: result?.passed ? "rgba(6,214,160,.15)" : "rgba(239,71,111,.15)",
            border: `4px solid ${result?.passed ? "var(--ll-success)" : "var(--ll-secondary)"}`,
            fontSize: "1.8rem",
            color: result?.passed ? "var(--ll-success)" : "var(--ll-secondary)"
          }}
        >
          {result?.score ?? 0}%
        </div>

        <div className="row g-2 mb-4">
          <div className="col-4">
            <div className="p-2 rounded" style={{ background: "#f8f9fc" }}>
              <div className="fw-bold">{result?.correctAnswers ?? result?.correct ?? "—"}/{result?.totalQuestions ?? result?.total ?? "—"}</div>
              <small className="text-muted">Correct</small>
            </div>
          </div>
          <div className="col-4">
            <div className="p-2 rounded" style={{ background: "#f8f9fc" }}>
              <div className="fw-bold" style={{ color: "var(--ll-primary)" }}>+{result?.creditsAwarded}</div>
              <small className="text-muted">Credits</small>
            </div>
          </div>
          <div className="col-4">
            <div className="p-2 rounded" style={{ background: "#f8f9fc" }}>
              <div className="fw-bold">#{result?.attempt?.attemptNumber}</div>
              <small className="text-muted">Attempt</small>
            </div>
          </div>
        </div>

        {result?.attempt?.attemptNumber > 3 && (
          <div className="alert alert-info" style={{ fontSize: ".85rem" }}>
            You have used all 3 credit-eligible attempts. You can still practice freely.
          </div>
        )}

        <button className="btn btn-ll px-4" onClick={() => setPhase("list")}>
          Back to Assessments
        </button>
      </div>
    </DashboardLayout>
  );
};

export default AssessmentPage;
