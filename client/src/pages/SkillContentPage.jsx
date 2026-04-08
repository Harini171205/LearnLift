import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import { Link, useNavigate, useParams } from "react-router-dom";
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

const PROGRAMMING_LANGUAGE_OPTIONS = [
  { value: "c", label: "C", editorLanguage: "c" },
  { value: "java", label: "Java", editorLanguage: "java" },
  { value: "python", label: "Python", editorLanguage: "python" },
  { value: "cpp", label: "C++", editorLanguage: "cpp" }
];

const STARTER_CODE_BY_LANGUAGE = {
  c: "#include <stdio.h>\n\nint main() {\n    // Write your code here\n    return 0;\n}\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}\n",
  java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}\n",
  python: "# Write your code here\n"
};

const SkillContentPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { skillId } = useParams();

  const [isAssessmentStarted, setIsAssessmentStarted] = useState(false);
  const [assessmentLoading, setAssessmentLoading] = useState(false);
  const [assessmentError, setAssessmentError] = useState("");
  const [assessment, setAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [hasFetchedAssessment, setHasFetchedAssessment] = useState(false);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);
  const [fullscreenWarning, setFullscreenWarning] = useState(false);
  const [fullscreenExitCount, setFullscreenExitCount] = useState(0);
  const [programmingLanguage, setProgrammingLanguage] = useState("python");
  const [programmingCode, setProgrammingCode] = useState(STARTER_CODE_BY_LANGUAGE.python);
  const [selectedProgrammingQuestionId, setSelectedProgrammingQuestionId] = useState("");
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [executionError, setExecutionError] = useState("");
  const [isFinished, setIsFinished] = useState(false);
  const [activeProgrammingTab, setActiveProgrammingTab] = useState("testcase");
  const [testcaseInput, setTestcaseInput] = useState("");
  const [testcaseOutput, setTestcaseOutput] = useState("");
  const [testResults, setTestResults] = useState([]);
  const [passedCount, setPassedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const { data: skill, loading, error } = useApiData(
    () => studentService.getSkillContent(skillId),
    [user?.email, skillId]
  );

  const contentMissing = !skill?.concepts && !skill?.notes && !skill?.explanation && !(skill?.resources || []).length;

  const isInFullscreen = () => Boolean(
    document.fullscreenElement
    || document.webkitFullscreenElement
    || document.msFullscreenElement
  );

  const enterFullscreen = async () => {
    const element = document.documentElement;
    const requestFullscreen =
      element.requestFullscreen
      || element.webkitRequestFullscreen
      || element.msRequestFullscreen;

    if (requestFullscreen) {
      await requestFullscreen.call(element);
    }
  };

  const leaveFullscreen = async () => {
    const exitFullscreen =
      document.exitFullscreen
      || document.webkitExitFullscreen
      || document.msExitFullscreen;

    if (exitFullscreen && isInFullscreen()) {
      await exitFullscreen.call(document);
    }
  };

  const loadAssessment = async () => {
    try {
      setAssessmentLoading(true);
      setAssessmentError("");

      const response = await studentService.getAssessments(skillId);
      const list = Array.isArray(response?.data) ? response.data : [];
      const selectedAssessment = list[0] || null;
      const skillQuestions = Array.isArray(selectedAssessment?.questions)
        ? selectedAssessment.questions
        : [];

      setAssessment(selectedAssessment);
      setQuestions(skillQuestions);
      setHasFetchedAssessment(true);
    } catch (err) {
      setAssessmentError(err.message || "Failed to load assessment questions");
      setAssessment(null);
      setQuestions([]);
      setHasFetchedAssessment(true);
    } finally {
      setAssessmentLoading(false);
    }
  };

  const startAssessment = async () => {
    setIsAssessmentStarted(true);
    setSelectedAnswers({});
    setFullscreenWarning(false);
    setFullscreenExitCount(0);
    setRunResult(null);
    setSubmitResult(null);
    setExecutionError("");
    setIsFinished(false);
    setActiveProgrammingTab("testcase");
    setTestcaseInput("");
    setTestcaseOutput("");
    setTestResults([]);
    setPassedCount(0);
    setTotalCount(0);
    setProgrammingLanguage("python");
    setProgrammingCode(STARTER_CODE_BY_LANGUAGE.python);

    await enterFullscreen().catch(() => null);

    if (!hasFetchedAssessment) {
      await loadAssessment();
    }
  };

  const backToLearning = () => {
    setIsAssessmentStarted(false);
    setIsFinished(false);
    leaveFullscreen().catch(() => null);
  };

  const goToAssessmentPage = () => {
    navigate(`/student/assessments?skillId=${encodeURIComponent(skillId || "")}&autostart=1`);
  };

  const returnToFullscreen = () => {
    enterFullscreen().catch(() => null);
  };

  const answeredCount = useMemo(
    () => Object.keys(selectedAnswers).length,
    [selectedAnswers]
  );

  const selectAnswer = (questionId, option) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const isProgrammingMode = useMemo(
    () => questions.some((question) => question.questionType === "programming"),
    [questions]
  );

  const programmingQuestions = useMemo(
    () => questions.filter((question) => question.questionType === "programming"),
    [questions]
  );

  const selectedProgrammingQuestion = useMemo(
    () => programmingQuestions.find((question) => String(question._id) === selectedProgrammingQuestionId) || programmingQuestions[0] || null,
    [programmingQuestions, selectedProgrammingQuestionId]
  );

  const setLanguage = (language) => {
    if (isFinished) return;
    setProgrammingLanguage(language);
    setProgrammingCode(STARTER_CODE_BY_LANGUAGE[language] || "");
    setRunResult(null);
    setSubmitResult(null);
    setExecutionError("");
    setTestcaseOutput("");
    setActiveProgrammingTab("testcase");
  };

  const runCode = async () => {
    if (isRunning || isSubmitting || isFinished) return;
    if (!selectedProgrammingQuestion?._id) {
      setExecutionError("Programming question not found.");
      return;
    }

    if (!programmingCode.trim()) {
      setExecutionError("Code cannot be empty.");
      return;
    }

    try {
      setIsRunning(true);
      setExecutionError("");
      setSubmitResult(null);
      setActiveProgrammingTab("testcase");

      const res = await studentService.runProgrammingCode({
        questionId: selectedProgrammingQuestion._id,
        language: programmingLanguage,
        sourceCode: programmingCode
      });

      setRunResult(res.data || null);
      const firstResult = (res.data?.testCaseResults || [])[0];
      setTestcaseInput(firstResult?.input || testcaseInput);
      setTestcaseOutput(String(firstResult?.userOutput || "").trim() || "(empty)");
    } catch (err) {
      setExecutionError(err.message);
    } finally {
      setIsRunning(false);
    }
  };

  const submitCode = async () => {
    if (isSubmitting || isRunning || isFinished) return null;
    if (!selectedProgrammingQuestion?._id) {
      setExecutionError("Programming question not found.");
      return null;
    }

    if (!programmingCode.trim()) {
      setExecutionError("Code cannot be empty.");
      return null;
    }

    try {
      setIsSubmitting(true);
      setExecutionError("");
      setActiveProgrammingTab("result");

      const res = await studentService.submitProgrammingCode({
        questionId: selectedProgrammingQuestion._id,
        language: programmingLanguage,
        sourceCode: programmingCode
      });

      const payload = res.data || null;
      setSubmitResult(payload);
      setTestResults(payload?.openTestCaseResults || []);
      setPassedCount(Number(payload?.passedCount) || 0);
      setTotalCount(Number(payload?.totalCount) || 0);
      const firstOpenResult = (payload?.openTestCaseResults || [])[0];
      if (firstOpenResult) {
        setTestcaseOutput(String(firstOpenResult.userOutput || "").trim() || "(empty)");
      }
      return payload;
    } catch (err) {
      setExecutionError(err.message);
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishProgrammingAssessment = async () => {
    if (!isProgrammingMode || isFinished || isRunning || isSubmitting) return;

    let finalSubmission = submitResult;
    if (!finalSubmission) {
      finalSubmission = await submitCode();
      if (!finalSubmission) return;
    }

    setPassedCount(Number(finalSubmission.passedCount) || 0);
    setTotalCount(Number(finalSubmission.totalCount) || 0);
    setTestResults(finalSubmission.openTestCaseResults || []);
    setIsFinished(true);
    setActiveProgrammingTab("result");
  };

  const passPercentage = useMemo(() => {
    if (!totalCount) return 0;
    return Math.round((passedCount / totalCount) * 100);
  }, [passedCount, totalCount]);

  useEffect(() => {
    if (!isProgrammingMode) return;
    if (!programmingQuestions.length) return;
    if (selectedProgrammingQuestionId) return;
    setSelectedProgrammingQuestionId(String(programmingQuestions[0]._id));
  }, [isProgrammingMode, programmingQuestions, selectedProgrammingQuestionId]);

  useEffect(() => {
    const firstOpen = selectedProgrammingQuestion?.openTestCases?.[0];
    if (firstOpen) {
      setTestcaseInput(firstOpen.input || "");
    }
  }, [selectedProgrammingQuestion]);

  useEffect(() => {
    if (!isAssessmentStarted) return undefined;

    const handleFullscreenChange = () => {
      const inFullscreen = isInFullscreen();
      if (!inFullscreen) {
        setFullscreenExitCount((prev) => prev + 1);
      }
      setIsFullscreenActive(inFullscreen);
      setFullscreenWarning(!inFullscreen);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);
    handleFullscreenChange();

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, [isAssessmentStarted]);

  useEffect(() => {
    if (!isAssessmentStarted) return undefined;

    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "Assessment is in progress. Are you sure you want to leave?";
      return event.returnValue;
    };

    const blockContextMenu = (event) => {
      event.preventDefault();
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("contextmenu", blockContextMenu);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("contextmenu", blockContextMenu);
    };
  }, [isAssessmentStarted]);

  return (
    <DashboardLayout title={skill?.name ? `${skill.name} Learning` : "Skill Learning"} navItems={navItems}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <Link to="/student/skills" className="btn btn-sm btn-outline-secondary">Back to Skills</Link>
        {isAssessmentStarted ? (
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={backToLearning}>
            Back to Learning
          </button>
        ) : null}
      </div>

      {loading && <div className="progress mb-3" style={{ height: 3 }}><div className="progress-bar progress-bar-animated w-100" /></div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {!loading && !error && skill && (
        <div className="card ll-chart-card">
          <div className="card-body" style={{ transition: "opacity 220ms ease" }}>
            <h5 className="fw-bold mb-1">{skill.name}</h5>
            <p className="text-muted mb-3 text-capitalize">{skill.category}</p>

            {!isAssessmentStarted ? (
              <>
                {contentMissing ? (
                  <div className="alert alert-info mb-3">Content will be added soon by faculty</div>
                ) : (
                  <>
                    {skill.concepts && (
                      <div className="mb-3">
                        <h6 className="fw-bold">Concepts</h6>
                        <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>{skill.concepts}</p>
                      </div>
                    )}

                    {skill.notes && (
                      <div className="mb-3">
                        <h6 className="fw-bold">Notes</h6>
                        <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>{skill.notes}</p>
                      </div>
                    )}

                    <div className="mb-3">
                      <h6 className="fw-bold">Explanation</h6>
                      <p className="mb-0" style={{ whiteSpace: "pre-wrap" }}>
                        {skill.explanation || "Explanation will be added soon by faculty."}
                      </p>
                    </div>

                    {(skill.resources || []).length > 0 && (
                      <div>
                        <h6 className="fw-bold">Resources</h6>
                        <ul className="mb-0">
                          {skill.resources.map((resource, index) => (
                            <li key={`${resource.url}-${index}`}>
                              <a href={resource.url} target="_blank" rel="noreferrer">{resource.title || resource.url}</a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                <div className="mt-4 p-3 rounded-3" style={{ background: "#f8f9fc", border: "1px solid #e9ecef" }}>
                  <p className="fw-semibold mb-2">Ready to test your understanding?</p>
                  <p className="text-muted mb-3" style={{ fontSize: ".9rem" }}>
                    Start the assessment when you feel confident with this learning content.
                  </p>
                  <button type="button" className="btn btn-ll" onClick={goToAssessmentPage}>
                    Start Assessment
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Assessment</h6>
                  <div className="d-flex align-items-center gap-2">
                    <span className={`badge ${isFullscreenActive ? "bg-success" : "bg-warning text-dark"}`} style={{ fontSize: ".76rem" }}>
                      {isFullscreenActive ? "Full Screen Mode Enabled" : "Full Screen Mode Off"}
                    </span>
                    <span className="text-muted" style={{ fontSize: ".88rem" }}>
                      {answeredCount} / {questions.length} answered
                    </span>
                    {isProgrammingMode && (
                      <button
                        type="button"
                        className="btn btn-sm btn-ll"
                        onClick={finishProgrammingAssessment}
                        disabled={isRunning || isSubmitting || isFinished}
                      >
                        {isFinished ? "Finished" : "Finish Assessment"}
                      </button>
                    )}
                  </div>
                </div>

                {fullscreenWarning && (
                  <div className="alert alert-warning d-flex justify-content-between align-items-center" style={{ fontSize: ".85rem" }}>
                    <span>
                      {fullscreenExitCount > 1
                        ? "You exited full screen multiple times. Repeated exits may lead to submission of your test."
                        : "You have exited full screen. Please return to continue the assessment."}
                    </span>
                    <button type="button" className="btn btn-sm btn-outline-dark" onClick={returnToFullscreen}>
                      Return to Full Screen
                    </button>
                  </div>
                )}

                {assessmentLoading && (
                  <div className="progress mb-3" style={{ height: 3 }}>
                    <div className="progress-bar progress-bar-animated w-100" />
                  </div>
                )}

                {assessmentError && <div className="alert alert-danger mb-0">{assessmentError}</div>}

                {!assessmentLoading && !assessmentError && !assessment && (
                  <div className="alert alert-warning mb-0">No assessment available for this skill yet.</div>
                )}

                {!assessmentLoading && !assessmentError && assessment && questions.length === 0 && (
                  <div className="alert alert-info mb-0">No questions available for this skill right now.</div>
                )}

                {!assessmentLoading && !assessmentError && questions.length > 0 && (
                  isProgrammingMode ? (
                    <div>
                      <div className="row g-3">
                        <div className="col-12 col-lg-5">
                          <div className="p-3 rounded-3" style={{ border: "1px solid #e9ecef", background: "#fff" }}>
                            <h6 className="fw-bold mb-3">Question</h6>
                            {programmingQuestions.length > 1 && (
                              <div className="mb-3">
                                <label className="form-label">Programming Question</label>
                                <select
                                  className="form-select"
                                  value={selectedProgrammingQuestion?._id || ""}
                                  onChange={(e) => setSelectedProgrammingQuestionId(e.target.value)}
                                  disabled={isFinished}
                                >
                                  {programmingQuestions.map((question, index) => (
                                    <option key={question._id} value={question._id}>
                                      Question {index + 1}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            {selectedProgrammingQuestion ? (
                              <>
                                <p className="mb-2" style={{ whiteSpace: "pre-wrap" }}>
                                  {selectedProgrammingQuestion.question}
                                </p>
                                {(selectedProgrammingQuestion.openTestCases || []).length > 0 && (
                                  <div className="mt-3">
                                    <h6 className="fw-semibold mb-2">Open Test Cases</h6>
                                    <div className="d-flex flex-column gap-2">
                                      {selectedProgrammingQuestion.openTestCases.map((testCase, index) => (
                                        <div key={`${selectedProgrammingQuestion._id}-open-${index}`} className="p-2 rounded" style={{ background: "#f8f9fc", fontSize: ".85rem" }}>
                                          <div><strong>Input:</strong> {testCase.input || "(empty)"}</div>
                                          <div><strong>Expected:</strong> {testCase.output || "(empty)"}</div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </>
                            ) : (
                              <p className="text-muted mb-0">No programming question selected.</p>
                            )}
                          </div>
                        </div>

                        <div className="col-12 col-lg-7">
                          <div className="p-3 rounded-3" style={{ border: "1px solid #e9ecef", background: "#fff" }}>
                            <div className="d-flex justify-content-between align-items-center mb-2">
                              <h6 className="fw-bold mb-0">Code Editor</h6>
                              <select
                                className="form-select form-select-sm"
                                style={{ maxWidth: 180 }}
                                value={programmingLanguage}
                                onChange={(e) => setLanguage(e.target.value)}
                                disabled={isFinished}
                              >
                                {PROGRAMMING_LANGUAGE_OPTIONS.map((option) => (
                                  <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                              </select>
                            </div>

                            <Editor
                              height="420px"
                              language={PROGRAMMING_LANGUAGE_OPTIONS.find((item) => item.value === programmingLanguage)?.editorLanguage || "python"}
                              value={programmingCode}
                              onChange={(value) => setProgrammingCode(value || "")}
                              options={{
                                minimap: { enabled: false },
                                fontSize: 14,
                                lineNumbers: "on",
                                automaticLayout: true,
                                scrollBeyondLastLine: false,
                                readOnly: isFinished
                              }}
                            />

                            <div className="d-flex gap-2 mt-3">
                              <button
                                type="button"
                                className="btn btn-outline-primary"
                                onClick={(event) => {
                                  event.preventDefault();
                                  runCode();
                                }}
                                disabled={isRunning || isSubmitting || isFinished}
                              >
                                {isRunning ? "Running..." : "Run Code"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-ll"
                                onClick={(event) => {
                                  event.preventDefault();
                                  submitCode();
                                }}
                                disabled={isSubmitting || isRunning || isFinished || !programmingCode.trim()}
                              >
                                {isSubmitting ? "Submitting..." : "Submit Code"}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 p-3 rounded-3" style={{ border: "1px solid #e9ecef", background: "#fff" }}>
                        <h6 className="fw-bold mb-2">Output</h6>

                        {executionError && <div className="alert alert-danger">{executionError}</div>}

                        <div className="d-flex gap-2 mb-3">
                          <button
                            type="button"
                            className={`btn btn-sm ${activeProgrammingTab === "testcase" ? "btn-ll" : "btn-outline-secondary"}`}
                            onClick={() => setActiveProgrammingTab("testcase")}
                          >
                            Testcase
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${activeProgrammingTab === "result" ? "btn-ll" : "btn-outline-secondary"}`}
                            onClick={() => setActiveProgrammingTab("result")}
                          >
                            Result
                          </button>
                        </div>

                        {isFinished && (
                          <div className={`alert ${passPercentage >= 70 ? "alert-success" : "alert-warning"}`}>
                            <p className="fw-semibold mb-1">{passPercentage >= 70 ? "Pass" : "Fail"}</p>
                            <p className="mb-1">You passed {passedCount} out of {totalCount} test cases.</p>
                            <p className="mb-1">Pass Percentage: {passPercentage}%</p>
                            <p className="mb-0">{passPercentage >= 70 ? "Good job!" : "Try again to improve."}</p>
                          </div>
                        )}

                        {activeProgrammingTab === "testcase" && (
                          <div>
                            <label className="form-label">Input</label>
                            <textarea
                              className="form-control font-monospace mb-3"
                              rows={4}
                              value={testcaseInput}
                              onChange={(e) => setTestcaseInput(e.target.value)}
                              disabled={isFinished}
                            />

                            <label className="form-label">Output</label>
                            <div className="p-2 rounded" style={{ background: "#f8f9fc", minHeight: 70, whiteSpace: "pre-wrap", fontFamily: "monospace" }}>
                              {testcaseOutput || "Run code to view output."}
                            </div>
                          </div>
                        )}

                        {activeProgrammingTab === "result" && (
                          <div>
                            {(testResults || []).length === 0 ? (
                              <p className="text-muted mb-0">Submit code to view detailed test results.</p>
                            ) : (
                              <div className="d-flex flex-column gap-2">
                                {testResults.map((item, index) => (
                                  <div
                                    key={`result-${index}`}
                                    className="p-2 rounded"
                                    style={{
                                      background: item.passed ? "rgba(6, 214, 160, 0.12)" : "rgba(239, 71, 111, 0.12)",
                                      border: `1px solid ${item.passed ? "rgba(6, 214, 160, 0.4)" : "rgba(239, 71, 111, 0.4)"}`,
                                      fontSize: ".85rem"
                                    }}
                                  >
                                    <div><strong>Input:</strong> {item.input || "(empty)"}</div>
                                    <div><strong>Expected Output:</strong> {item.expectedOutput || "(empty)"}</div>
                                    <div><strong>Your Output:</strong> {String(item.userOutput || "").trim() || "(empty)"}</div>
                                    <div><strong>Status:</strong> {item.passed ? "Pass" : "Fail"}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        {!runResult && !submitResult && !executionError && activeProgrammingTab === "testcase" && (
                          <p className="text-muted mt-3 mb-0">Run code to see output here. Submit code to view result tab summary.</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      {questions.map((question, index) => {
                        const qid = String(question._id || index);
                        const options = Array.isArray(question.options) ? question.options : [];
                        return (
                          <div key={qid} className="mb-3 p-3 rounded-3" style={{ border: "1px solid #e9ecef", background: "#fff" }}>
                            <p className="fw-semibold mb-2">{index + 1}. {question.question}</p>

                            <div className="d-flex flex-column gap-2">
                              {options.map((option, optionIndex) => (
                                <label
                                  key={`${qid}-${optionIndex}`}
                                  className="d-flex align-items-center gap-2 p-2 rounded"
                                  style={{
                                    cursor: "pointer",
                                    background: selectedAnswers[qid] === option ? "rgba(79,110,247,.1)" : "#f8f9fc",
                                    border: selectedAnswers[qid] === option ? "1.5px solid var(--ll-primary)" : "1.5px solid transparent"
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name={`question-${qid}`}
                                    value={option}
                                    checked={selectedAnswers[qid] === option}
                                    onChange={() => selectAnswer(qid, option)}
                                  />
                                  <span>{option}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default SkillContentPage;
