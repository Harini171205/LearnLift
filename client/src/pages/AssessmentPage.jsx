import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard",      path: "/student/dashboard" },
  { label: "Leaderboard",    path: "/leaderboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments",    path: "/student/assessments" },
  { label: "Submissions",    path: "/student/submissions" },
  { label: "History",        path: "/student/history" }
];

const PROGRAMMING_LANGUAGE_OPTIONS = [
  { value: "c", label: "C" },
  { value: "java", label: "Java" },
  { value: "python", label: "Python" },
  { value: "cpp", label: "C++" }
];

const STARTER_CODE_BY_LANGUAGE = {
  c: "#include <stdio.h>\n\nint main() {\n    // Write your code here\n    return 0;\n}\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your code here\n    return 0;\n}\n",
  java: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your code here\n    }\n}\n",
  python: "# Write your code here\n"
};

const VIOLATION_AUTO_SUBMIT_SECONDS = 10;
const AI_SAMPLE_INTERVAL_MS = 5000;
const LOW_IDENTITY_CONFIDENCE_THRESHOLD = 0.55;

const sanitizeAssessmentLevels = (levels) => (
  Array.isArray(levels)
    ? [...new Set(levels.map((item) => String(item || "").trim()).filter(Boolean))]
    : []
);

const resolveMcqLevelTag = (question, levels) => {
  if (!Array.isArray(levels) || levels.length === 0) return "";

  const difficulty = String(question?.difficultyLevel || "").trim().toLowerCase();
  if (difficulty) {
    const difficultyMatch = levels.find((levelLabel) => levelLabel.toLowerCase() === difficulty);
    if (difficultyMatch) return difficultyMatch;
  }

  const numericLevel = Number(question?.level);
  if (Number.isInteger(numericLevel) && numericLevel >= 1 && numericLevel <= levels.length) {
    return levels[numericLevel - 1];
  }

  return levels[0] || "";
};

/** PHASE: list | quiz | result */
const AssessmentPage = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const requestedSkillId = searchParams.get("skillId") || "";
  const requestedAssessmentId = searchParams.get("assessmentId") || "";
  const shouldAutoStart = searchParams.get("autostart") === "1";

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
  const [fullscreenWarning, setFullscreenWarning] = useState(false);
  const [fullscreenExitCount, setFullscreenExitCount] = useState(0);
  const [isFullscreenActive, setIsFullscreenActive] = useState(false);
  const [programmingLanguage, setProgrammingLanguage] = useState("python");
  const [programmingCode, setProgrammingCode] = useState(STARTER_CODE_BY_LANGUAGE.python);
  const [runResult, setRunResult] = useState(null);
  const [programmingSummary, setProgrammingSummary] = useState(null);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isSubmittingCode, setIsSubmittingCode] = useState(false);
  const [codeExecutionError, setCodeExecutionError] = useState("");
  const [testResults, setTestResults] = useState([]);
  const [passedCount, setPassedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [isTestMode, setIsTestMode] = useState(false);
  const [isFinishingAssessment, setIsFinishingAssessment] = useState(false);
  const [isCameraEnabled, setIsCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isRequestingCamera, setIsRequestingCamera] = useState(false);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [activeViolation, setActiveViolation] = useState("");
  const [violationSecondsLeft, setViolationSecondsLeft] = useState(0);
  const [aiProctoringStatus, setAiProctoringStatus] = useState("warming-up");
  const [aiAttentionReason, setAiAttentionReason] = useState("");
  const [aiSummary, setAiSummary] = useState({
    samplesAnalyzed: 0,
    noFaceEvents: 0,
    multiFaceEvents: 0,
    identityLowEvents: 0,
    highestRiskScore: 0,
    finalRiskScore: 0,
    lastIdentityConfidence: null,
    latestAlert: ""
  });
  const videoRef = useRef(null);
  const analysisCanvasRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const violationTimeoutRef = useRef(null);
  const violationIntervalRef = useRef(null);
  const aiIntervalRef = useRef(null);
  const aiProcessingRef = useRef(false);
  const faceDetectorRef = useRef(null);
  const referenceFaceSignatureRef = useRef(null);
  const streaksRef = useRef({ noFace: 0, multiFace: 0, identityLow: 0 });
  const submittedRef                              = useRef(false);

  const stopAiMonitoring = () => {
    if (aiIntervalRef.current) {
      window.clearInterval(aiIntervalRef.current);
      aiIntervalRef.current = null;
    }
    aiProcessingRef.current = false;
  };

  const resetAiMonitoringState = () => {
    stopAiMonitoring();
    referenceFaceSignatureRef.current = null;
    streaksRef.current = { noFace: 0, multiFace: 0, identityLow: 0 };
    setAiAttentionReason("");
    setAiProctoringStatus("warming-up");
    setAiSummary({
      samplesAnalyzed: 0,
      noFaceEvents: 0,
      multiFaceEvents: 0,
      identityLowEvents: 0,
      highestRiskScore: 0,
      finalRiskScore: 0,
      lastIdentityConfidence: null,
      latestAlert: ""
    });
  };

  const ensureFaceDetector = async () => {
    if (faceDetectorRef.current) return faceDetectorRef.current;
    if (typeof window === "undefined" || typeof window.FaceDetector === "undefined") {
      return null;
    }
    try {
      const detector = new window.FaceDetector({
        fastMode: true,
        maxDetectedFaces: 5
      });
      faceDetectorRef.current = detector;
      return detector;
    } catch (err) {
      return null;
    }
  };

  const clampBox = (box, width, height) => {
    const x = Math.max(0, Math.floor(box.x || 0));
    const y = Math.max(0, Math.floor(box.y || 0));
    const maxWidth = Math.max(1, Math.floor(width - x));
    const maxHeight = Math.max(1, Math.floor(height - y));
    return {
      x,
      y,
      width: Math.max(1, Math.min(Math.floor(box.width || 1), maxWidth)),
      height: Math.max(1, Math.min(Math.floor(box.height || 1), maxHeight))
    };
  };

  const calculateFaceSignature = (videoElement, faceBox) => {
    if (!videoElement || !faceBox) return null;

    if (!analysisCanvasRef.current) {
      analysisCanvasRef.current = document.createElement("canvas");
      analysisCanvasRef.current.width = 16;
      analysisCanvasRef.current.height = 16;
    }

    const canvas = analysisCanvasRef.current;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;

    const sourceWidth = videoElement.videoWidth || 0;
    const sourceHeight = videoElement.videoHeight || 0;
    if (!sourceWidth || !sourceHeight) return null;

    const box = clampBox(faceBox, sourceWidth, sourceHeight);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      videoElement,
      box.x,
      box.y,
      box.width,
      box.height,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const imageData = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const signature = [];
    for (let index = 0; index < imageData.length; index += 4) {
      const gray = (imageData[index] + imageData[index + 1] + imageData[index + 2]) / 3;
      signature.push(gray / 255);
    }
    return signature;
  };

  const compareSignatures = (baseSignature, candidateSignature) => {
    if (!Array.isArray(baseSignature) || !Array.isArray(candidateSignature)) return null;
    if (baseSignature.length === 0 || baseSignature.length !== candidateSignature.length) return null;

    let absoluteDiff = 0;
    for (let index = 0; index < baseSignature.length; index += 1) {
      absoluteDiff += Math.abs(baseSignature[index] - candidateSignature[index]);
    }

    return Math.max(0, 1 - (absoluteDiff / baseSignature.length));
  };

  const clearViolationCountdown = () => {
    if (violationTimeoutRef.current) {
      window.clearTimeout(violationTimeoutRef.current);
      violationTimeoutRef.current = null;
    }
    if (violationIntervalRef.current) {
      window.clearInterval(violationIntervalRef.current);
      violationIntervalRef.current = null;
    }
    setActiveViolation("");
    setViolationSecondsLeft(0);
  };

  const stopCameraStream = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsCameraEnabled(false);
  };

  const stopVideoRecording = async () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === "inactive") {
      mediaRecorderRef.current = null;
      return;
    }

    await new Promise((resolve) => {
      let done = false;
      const resolveOnce = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const handleStop = () => {
        recorder.removeEventListener("stop", handleStop);
        resolveOnce();
      };
      recorder.addEventListener("stop", handleStop);
      recorder.stop();
      window.setTimeout(resolveOnce, 1200);
    });

    mediaRecorderRef.current = null;
  };

  const startVideoRecording = async (stream, resetChunks = false) => {
    if (typeof MediaRecorder === "undefined") {
      setCameraError("Video recording is not supported in this browser.");
      return;
    }

    if (resetChunks) {
      recordedChunksRef.current = [];
    }

    await stopVideoRecording();

    try {
      const preferredMimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType: preferredMimeType });
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
    } catch (err) {
      setCameraError(err?.message || "Unable to start video recording.");
    }
  };

  const finalizeAndUploadAssessmentVideo = async () => {
    await stopVideoRecording();

    if (!recordedChunksRef.current.length) {
      return "";
    }

    try {
      setIsUploadingVideo(true);
      const videoBlob = new Blob(recordedChunksRef.current, { type: "video/webm" });
      const formData = new FormData();
      formData.append("video", videoBlob, `assessment-${Date.now()}.webm`);
      const uploadRes = await studentService.uploadAssessmentVideo(formData);
      recordedChunksRef.current = [];
      return String(uploadRes?.data?.video_url || uploadRes?.data?.videoUrl || "");
    } catch (err) {
      setCameraError(err.message || "Failed to upload assessment video.");
      return "";
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const requestCameraAccess = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera is not supported in this browser.");
      return false;
    }

    try {
      setIsRequestingCamera(true);
      setCameraError("");

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          frameRate: { ideal: 24, max: 30 }
        },
        audio: false
      });

      stopCameraStream();
      cameraStreamRef.current = stream;
      setIsCameraEnabled(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => null);
      }

      if (phase === "quiz") {
        await startVideoRecording(stream, false);
      }
      return true;
    } catch (err) {
      setIsCameraEnabled(false);
      setCameraError(err?.message || "Unable to access camera. Please allow permission and try again.");
      return false;
    } finally {
      setIsRequestingCamera(false);
    }
  };

  const runAiProctoringSample = async () => {
    if (aiProcessingRef.current || !videoRef.current || phase !== "quiz" || !isTestMode || submittedRef.current) {
      return;
    }

    try {
      aiProcessingRef.current = true;
      const detector = await ensureFaceDetector();
      if (!detector) {
        setAiProctoringStatus("unsupported");
        return;
      }

      const videoElement = videoRef.current;
      if (!videoElement.videoWidth || !videoElement.videoHeight || videoElement.readyState < 2) {
        return;
      }

      const faces = await detector.detect(videoElement);
      const faceCount = Array.isArray(faces) ? faces.length : 0;
      const primaryFace = faces?.[0]?.boundingBox;

      let identityConfidence = null;
      if (faceCount === 1 && primaryFace) {
        const currentSignature = calculateFaceSignature(videoElement, primaryFace);
        if (currentSignature?.length) {
          if (!referenceFaceSignatureRef.current) {
            referenceFaceSignatureRef.current = currentSignature;
            identityConfidence = 1;
          } else {
            identityConfidence = compareSignatures(referenceFaceSignatureRef.current, currentSignature);
          }
        }
      }

      const nextStreaks = { ...streaksRef.current };
      nextStreaks.noFace = faceCount === 0 ? nextStreaks.noFace + 1 : 0;
      nextStreaks.multiFace = faceCount > 1 ? nextStreaks.multiFace + 1 : 0;
      const isIdentityLow = identityConfidence !== null && identityConfidence < LOW_IDENTITY_CONFIDENCE_THRESHOLD;
      nextStreaks.identityLow = isIdentityLow ? nextStreaks.identityLow + 1 : 0;
      streaksRef.current = nextStreaks;

      const analysisRes = await studentService.analyzeProctoringSample({
        faceCount,
        identityConfidence,
        noFaceStreak: nextStreaks.noFace,
        multiFaceStreak: nextStreaks.multiFace,
        identityLowStreak: nextStreaks.identityLow
      });
      const analyzed = analysisRes?.data || {};
      const decision = analyzed?.decision || {};
      const riskScore = Number(analyzed?.riskScore || 0);

      setAiSummary((prev) => ({
        samplesAnalyzed: prev.samplesAnalyzed + 1,
        noFaceEvents: prev.noFaceEvents + (faceCount === 0 ? 1 : 0),
        multiFaceEvents: prev.multiFaceEvents + (faceCount > 1 ? 1 : 0),
        identityLowEvents: prev.identityLowEvents + (isIdentityLow ? 1 : 0),
        highestRiskScore: Math.max(prev.highestRiskScore, riskScore),
        finalRiskScore: riskScore,
        lastIdentityConfidence: identityConfidence,
        latestAlert: decision.attentionReason || prev.latestAlert || ""
      }));

      if (decision.autoSubmit) {
        setAiAttentionReason(decision.attentionReason || "ai-proctoring-violation");
      } else if (decision.requiresReview) {
        setAiAttentionReason(decision.attentionReason || "ai-review-required");
      } else {
        setAiAttentionReason("");
      }

      if (faceCount === 0) {
        setAiProctoringStatus("no-face");
      } else if (faceCount > 1) {
        setAiProctoringStatus("multiple-faces");
      } else if (isIdentityLow) {
        setAiProctoringStatus("identity-mismatch");
      } else {
        setAiProctoringStatus("monitoring");
      }
    } catch (err) {
      setAiProctoringStatus("error");
    } finally {
      aiProcessingRef.current = false;
    }
  };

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

  const resolveSkillId = (assessment) => String(
    assessment?.skill?._id
    || assessment?.skill?.id
    || assessment?.skillId
    || assessment?.skill
    || ""
  );

  useEffect(() => {
    (async () => {
      try {
        setLoadingList(true);
        setError("");

        const res = await studentService.getAssessments(requestedSkillId);
        const fetched = Array.isArray(res.data) ? res.data : [];
        const bySkill = requestedSkillId
          ? fetched.filter((item) => resolveSkillId(item) === requestedSkillId)
          : fetched;
        const filtered = requestedAssessmentId
          ? bySkill.filter((item) => String(item?._id || "") === requestedAssessmentId)
          : bySkill;

        setAssessments(filtered);

        if (shouldAutoStart && filtered.length > 0) {
          const preferred = requestedAssessmentId
            ? filtered.find((item) => String(item?._id || "") === requestedAssessmentId) || filtered[0]
            : filtered[0];
          startQuiz(preferred);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingList(false);
      }
    })();
  }, [user, requestedSkillId, requestedAssessmentId, shouldAutoStart]);

  const startQuiz = async (assessment) => {
    setError("");
    resetAiMonitoringState();
    const cameraGranted = await requestCameraAccess();
    if (!cameraGranted) {
      setError("Camera access is required to start an assessment.");
      return;
    }

    setSelectedAssessment(assessment);
    setAnswers({});
    setCode("");
    setResult(null);
    setStartTime(Date.now());
    setTimeLeftSeconds((assessment.timeLimitMinutes || 30) * 60);
    setFullscreenWarning(false);
    setFullscreenExitCount(0);
    submittedRef.current = false;
    setProgrammingLanguage("python");
    setProgrammingCode(STARTER_CODE_BY_LANGUAGE.python);
    setRunResult(null);
    setProgrammingSummary(null);
    setTestResults([]);
    setPassedCount(0);
    setTotalCount(0);
    setCodeExecutionError("");
    clearViolationCountdown();
    recordedChunksRef.current = [];
    setIsTestMode(true);
    setPhase("quiz");
    enterFullscreen().catch(() => null);
    await startVideoRecording(cameraStreamRef.current, true);
  };

  const returnToFullscreen = () => {
    enterFullscreen().catch(() => null);
  };

  const selectAnswer = (questionId, option) =>
    setAnswers((prev) => ({ ...prev, [String(questionId)]: option }));

  const submitQuiz = async ({ forceSubmit = false, violationReason = "" } = {}) => {
    if (submittedRef.current) return;
    if (!forceSubmit && !isCameraEnabled) {
      setError("Camera must remain enabled to submit the assessment.");
      return;
    }
    try {
      submittedRef.current = true;
      setSubmitting(true);
      setError("");
      const questions = selectedAssessment.questions || [];
      const timeTaken = Math.round((Date.now() - startTime) / 1000);
      const videoUrl = await finalizeAndUploadAssessmentVideo();
      if (!videoUrl) {
        submittedRef.current = false;
        setError("Video upload failed. Please enable camera and try submitting again.");
        return;
      }

      const res = await studentService.submitAssessment({
        assessmentId: selectedAssessment._id,
        timeTakenInSeconds: timeTaken,
        videoUrl,
        video_url: videoUrl,
        metadata: {
          answers,
          code,
          videoUrl,
          video_url: videoUrl,
          proctoring: {
            forceSubmitted: forceSubmit,
            violationReason,
            aiSummary,
            videoUrl,
            video_url: videoUrl
          },
          questionIds: questions.map((question) => String(question._id))
        }
      });

      setResult(res.data);
        clearViolationCountdown();
        setIsTestMode(false);
      setPhase("result");
      leaveFullscreen().catch(() => null);
    } catch (err) {
      submittedRef.current = false;
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (phase !== "quiz" || !isTestMode) return undefined;

    const timerId = window.setInterval(() => {
      setTimeLeftSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [phase, isTestMode]);

  useEffect(() => {
    if (phase !== "quiz" || !isTestMode) return undefined;

    const handleFullscreenChange = () => {
      const inFullscreen = isInFullscreen();
      if (!inFullscreen) {
        setFullscreenExitCount((prev) => prev + 1);
      }
      setFullscreenWarning(!inFullscreen);
      setIsFullscreenActive(inFullscreen);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    // Initialize fullscreen indicator and warning state immediately for active quiz.
    handleFullscreenChange();

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, [phase, isTestMode]);

  useEffect(() => {
    if (phase !== "quiz" || !isTestMode) return undefined;

    const blockNavigationClick = (event) => {
      const anchor = event.target?.closest?.("a[href]");
      if (!anchor) return;

      event.preventDefault();
      event.stopPropagation();
      setError("Test mode is active. Finish the assessment before leaving this page.");
    };

    document.addEventListener("click", blockNavigationClick, true);
    return () => {
      document.removeEventListener("click", blockNavigationClick, true);
    };
  }, [phase, isTestMode]);

  useEffect(() => {
    if (phase !== "quiz") return undefined;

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
  }, [phase]);

  useEffect(() => {
    if (phase !== "quiz" || !isTestMode || !isCameraEnabled || submittedRef.current) {
      stopAiMonitoring();
      return undefined;
    }

    runAiProctoringSample();
    aiIntervalRef.current = window.setInterval(() => {
      runAiProctoringSample();
    }, AI_SAMPLE_INTERVAL_MS);

    return () => {
      stopAiMonitoring();
    };
  }, [phase, isTestMode, isCameraEnabled]);

  useEffect(() => {
    if (phase !== "quiz") {
      stopCameraStream();
      stopAiMonitoring();
      clearViolationCountdown();
      stopVideoRecording().catch(() => null);
      recordedChunksRef.current = [];
    }

    return () => {
      stopCameraStream();
      stopAiMonitoring();
      clearViolationCountdown();
      stopVideoRecording().catch(() => null);
      recordedChunksRef.current = [];
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "quiz" || !isTestMode || !cameraStreamRef.current) return undefined;

    const track = cameraStreamRef.current.getVideoTracks()[0];
    if (!track) {
      setIsCameraEnabled(false);
      return undefined;
    }

    const handleCameraEnded = () => {
      setIsCameraEnabled(false);
      setCameraError("Camera stream ended. Re-enable camera immediately.");
    };

    track.addEventListener("ended", handleCameraEnded);

    return () => {
      track.removeEventListener("ended", handleCameraEnded);
    };
  }, [phase, isTestMode, isCameraEnabled]);

  useEffect(() => {
    if (phase === "quiz" && timeLeftSeconds === 0 && !submitting && selectedAssessment) {
      if (selectedAssessment?.assessmentType === "programming") {
        finishProgrammingAssessment();
      } else {
        submitQuiz();
      }
    }
  }, [phase, timeLeftSeconds, submitting, selectedAssessment]);

  const isProgramming = selectedAssessment?.assessmentType === "programming";
  const questions = Array.isArray(selectedAssessment?.questions)
    ? selectedAssessment.questions.slice(0, selectedAssessment?.questionCount || 20)
    : [];
  const assessmentLevels = sanitizeAssessmentLevels(selectedAssessment?.levels);
  const showMcqLevelTags = !isProgramming && assessmentLevels.length > 0;
  const mcqQuestionGroups = showMcqLevelTags
    ? questions.reduce((acc, question) => {
      const levelTag = resolveMcqLevelTag(question, assessmentLevels) || "General";
      const group = acc.find((item) => item.label === levelTag);
      if (group) {
        group.items.push(question);
      } else {
        acc.push({ label: levelTag, items: [question] });
      }
      return acc;
    }, [])
    : [];
  const selectedProgrammingQuestion = isProgramming
    ? questions.find((item) => item.questionType === "programming") || questions[0] || null
    : null;

  const openProgrammingTestCases = Array.isArray(selectedProgrammingQuestion?.openTestCases)
    ? selectedProgrammingQuestion.openTestCases
    : [];

  const fallbackOpenTestCases = openProgrammingTestCases.length > 0
    ? openProgrammingTestCases
    : (selectedProgrammingQuestion?.sampleTestCaseInput || selectedProgrammingQuestion?.expectedOutput)
      ? [{ input: selectedProgrammingQuestion?.sampleTestCaseInput || "", output: selectedProgrammingQuestion?.expectedOutput || "" }]
      : [];

  const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  const handleProgrammingLanguageChange = (language) => {
    setProgrammingLanguage(language);
    setProgrammingCode(STARTER_CODE_BY_LANGUAGE[language] || "");
    setRunResult(null);
    setProgrammingSummary(null);
    setCodeExecutionError("");
  };

  const handleRunCode = async (event) => {
    event.preventDefault();
    if (isRunningCode || isSubmittingCode || submitting) return;

    if (!selectedProgrammingQuestion?._id) {
      setCodeExecutionError("Programming question not found.");
      return;
    }

    if (!programmingCode.trim()) {
      setCodeExecutionError("Code cannot be empty.");
      return;
    }

    try {
      setIsRunningCode(true);
      setCodeExecutionError("");
      setProgrammingSummary(null);

      const response = await studentService.runProgrammingCode({
        questionId: selectedProgrammingQuestion._id,
        language: programmingLanguage,
        sourceCode: programmingCode
      });

      setRunResult(response?.data || null);
    } catch (err) {
      setCodeExecutionError(err.message);
    } finally {
      setIsRunningCode(false);
    }
  };

  const handleSubmitCode = async (event) => {
    event.preventDefault();
    if (isSubmittingCode || isRunningCode || submitting || isFinishingAssessment) return;

    if (!selectedProgrammingQuestion?._id) {
      setCodeExecutionError("Programming question not found.");
      return;
    }

    if (!programmingCode.trim()) {
      setCodeExecutionError("Code cannot be empty.");
      return;
    }

    try {
      setIsSubmittingCode(true);
      setCodeExecutionError("");

      const executionResponse = await studentService.submitProgrammingCode({
        questionId: selectedProgrammingQuestion._id,
        language: programmingLanguage,
        sourceCode: programmingCode
      });

      const summary = executionResponse?.data || {};
      setProgrammingSummary(summary);
      setTestResults(summary.openTestCaseResults || []);
      setPassedCount(Number(summary.passedCount) || 0);
      setTotalCount(Number(summary.totalCount) || 0);
    } catch (err) {
      setCodeExecutionError(err.message);
    } finally {
      setIsSubmittingCode(false);
    }
  };

  const finishProgrammingAssessment = async (event, { forceSubmit = false, violationReason = "" } = {}) => {
    if (event) event.preventDefault();
    if (!isProgramming || isFinishingAssessment || isRunningCode || isSubmittingCode || submitting) return;

    if (!forceSubmit && !isCameraEnabled) {
      setCodeExecutionError("Camera must remain enabled to finish the assessment.");
      return;
    }

    if (!programmingCode.trim()) {
      setCodeExecutionError("Code cannot be empty.");
      return;
    }

    if (!forceSubmit && !programmingSummary) {
      setCodeExecutionError("Submit code once before finishing assessment.");
      return;
    }

    if (submittedRef.current) return;
    submittedRef.current = true;

    try {
      setIsFinishingAssessment(true);
      setSubmitting(true);
      setCodeExecutionError("");

      const summary = programmingSummary || {
        passedCount: 0,
        totalCount: 0,
        openTestCasesPassed: 0,
        openTestCasesTotal: 0,
        hiddenTestCasesPassed: 0,
        hiddenTestCasesTotal: 0
      };
      const score = Number(summary.totalCount)
        ? Math.round((Number(summary.passedCount || 0) / Number(summary.totalCount)) * 100)
        : 0;
      const timeTaken = Math.round((Date.now() - startTime) / 1000);
      const videoUrl = await finalizeAndUploadAssessmentVideo();
      if (!videoUrl) {
        submittedRef.current = false;
        setCodeExecutionError("Video upload failed. Please enable camera and try finishing again.");
        return;
      }

      const submitResponse = await studentService.submitAssessment({
        assessmentId: selectedAssessment._id,
        score,
        timeTakenInSeconds: timeTaken,
        videoUrl,
        video_url: videoUrl,
        metadata: {
          language: programmingLanguage,
          sourceCode: programmingCode,
          programming: {
            passedCount: summary.passedCount,
            totalCount: summary.totalCount,
            openTestCasesPassed: summary.openTestCasesPassed,
            openTestCasesTotal: summary.openTestCasesTotal,
            hiddenTestCasesPassed: summary.hiddenTestCasesPassed,
            hiddenTestCasesTotal: summary.hiddenTestCasesTotal
          },
          proctoring: {
            forceSubmitted: forceSubmit,
            violationReason,
            aiSummary,
            videoUrl,
            video_url: videoUrl
          },
          questionIds: questions.map((question) => String(question._id))
        }
      });

      const payload = submitResponse?.data || {};
      setResult({ ...payload, programmingSummary: summary });
      clearViolationCountdown();
      setIsTestMode(false);
      setPhase("result");
      leaveFullscreen().catch(() => null);
    } catch (err) {
      submittedRef.current = false;
      setCodeExecutionError(err.message);
    } finally {
      setSubmitting(false);
      setIsFinishingAssessment(false);
    }
  };

  const autoSubmitForViolation = (reason) => {
    if (submittedRef.current || !selectedAssessment) return;

    if (selectedAssessment?.assessmentType === "programming") {
      finishProgrammingAssessment(null, { forceSubmit: true, violationReason: reason });
      return;
    }

    submitQuiz({ forceSubmit: true, violationReason: reason });
  };

  useEffect(() => {
    if (phase !== "quiz" || !isTestMode || !selectedAssessment || submittedRef.current) {
      clearViolationCountdown();
      return undefined;
    }

    let violationType = "";
    if (!isFullscreenActive) {
      violationType = "fullscreen";
    } else if (!isCameraEnabled) {
      violationType = "camera";
    } else if (aiAttentionReason && (aiAttentionReason.includes("persisted") || aiAttentionReason.includes("multiple-faces"))) {
      violationType = "ai";
    }

    if (!violationType) {
      clearViolationCountdown();
      return undefined;
    }

    if (activeViolation === violationType && violationTimeoutRef.current) {
      return undefined;
    }

    clearViolationCountdown();
    setActiveViolation(violationType);
    setViolationSecondsLeft(VIOLATION_AUTO_SUBMIT_SECONDS);

    violationIntervalRef.current = window.setInterval(() => {
      setViolationSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    violationTimeoutRef.current = window.setTimeout(() => {
      autoSubmitForViolation(violationType);
    }, VIOLATION_AUTO_SUBMIT_SECONDS * 1000);

    return () => undefined;
  }, [phase, isTestMode, selectedAssessment, isFullscreenActive, isCameraEnabled, aiAttentionReason, activeViolation]);

  // ---- LIST PHASE ----
  if (phase === "list") return (
    <DashboardLayout title="Assessments" navItems={navItems}>
      {error && <div className="alert alert-danger">{error}</div>}
      {loadingList && <div className="progress mb-3" style={{ height: 3 }}><div className="progress-bar progress-bar-animated w-100" /></div>}

      {!loadingList && assessments.length === 0 ? (
        <div className="card-section text-center py-5 text-muted">
          {requestedSkillId
            ? "No assessments found for this skill yet."
            : "No assessments available yet. Ask your faculty to create assessments."}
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
                  {a.level !== null && a.level !== undefined && (
                    <span className="badge bg-secondary" style={{ fontSize: ".75rem" }}>L{a.level}</span>
                  )}
                </div>
                <h6 className="fw-bold mb-1">{a.skill?.name || "Skill"}</h6>
                <p className="text-muted mb-2" style={{ fontSize: ".82rem" }}>
                  {a.questions?.length || 0} question{a.questions?.length !== 1 ? "s" : ""}
                </p>
                <p className="text-muted mb-3" style={{ fontSize: ".8rem" }}>
                  Pass mark: {a.passPercentage || 80}% &nbsp;|&nbsp; {a.timeLimitMinutes || 30} min &nbsp;|&nbsp; credits are assigned only after Credits Team review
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
  if (phase === "quiz") {
    if (!selectedAssessment) {
      return (
        <DashboardLayout title="Assessments" navItems={navItems}>
          <div className="alert alert-warning">Assessment could not be loaded. Please try again.</div>
          <button className="btn btn-outline-secondary btn-sm" onClick={() => setPhase("list")}>Back to assessments</button>
        </DashboardLayout>
      );
    }

    return (
    <DashboardLayout
      title={selectedAssessment?.level !== null && selectedAssessment?.level !== undefined
        ? `${selectedAssessment?.skill?.name} – Level ${selectedAssessment?.level}`
        : `${selectedAssessment?.skill?.name}`}
      navItems={navItems}
    >
      {error && <div className="alert alert-danger">{error}</div>}

      <div className="d-flex justify-content-between align-items-center mb-3">
        <button
          className="btn btn-sm btn-outline-secondary"
          onClick={() => {
            if (isTestMode) {
              setError("Test mode is active. Finish the assessment before leaving this page.");
              return;
            }
            setPhase("list");
          }}
          disabled={isTestMode}
          title={isTestMode ? "Finish assessment to leave test mode" : "Back"}
        >
          ← Back
        </button>
        <div className="d-flex align-items-center gap-3">
          <span className={`badge ${isFullscreenActive ? "bg-success" : "bg-warning text-dark"}`} style={{ fontSize: ".78rem" }}>
            {isFullscreenActive ? "Full Screen Mode Enabled" : "Full Screen Mode Off"}
          </span>
          <span className="text-muted" style={{ fontSize: ".85rem" }}>
            {Object.keys(answers).length} / {questions.length} answered
          </span>
          <span className={`badge ${timeLeftSeconds < 120 ? "bg-danger" : "bg-dark"}`} style={{ fontSize: ".9rem" }}>
            ⏱ {formatTime(timeLeftSeconds)}
          </span>
          {isProgramming && (
            <button
              type="button"
              className="btn btn-sm btn-ll"
              onClick={finishProgrammingAssessment}
              disabled={isUploadingVideo || !isCameraEnabled || !programmingSummary || isRunningCode || isSubmittingCode || isFinishingAssessment || submitting}
            >
              {isUploadingVideo ? "Uploading Video..." : isFinishingAssessment ? "Finishing..." : "Finish Assessment"}
            </button>
          )}
        </div>
      </div>

      <div className="card-section mb-3" style={{ background: "#f8f9fc" }}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div>
            <span className={`badge ${isCameraEnabled ? "bg-success" : "bg-secondary"}`}>
              {isCameraEnabled ? "Camera On" : "Camera Off"}
            </span>
            <span className={`badge ms-2 ${
              aiProctoringStatus === "monitoring"
                ? "bg-success"
                : aiProctoringStatus === "unsupported"
                  ? "bg-secondary"
                  : aiProctoringStatus === "warming-up"
                    ? "bg-info"
                    : "bg-warning text-dark"
            }`}>
              AI: {aiProctoringStatus}
            </span>
            <span className="ms-2 text-muted" style={{ fontSize: ".84rem" }}>
              Keep your camera enabled during assessment.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={requestCameraAccess}
            disabled={isRequestingCamera}
          >
            {isRequestingCamera ? "Enabling..." : isCameraEnabled ? "Refresh Camera" : "Enable Camera"}
          </button>
        </div>

        {cameraError && (
          <div className="alert alert-warning py-2 mb-2" style={{ fontSize: ".84rem" }}>
            {cameraError}
          </div>
        )}

        <div
          style={{
            width: 220,
            height: 140,
            borderRadius: 8,
            overflow: "hidden",
            border: "1px solid #dfe4f3",
            background: "#111",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            style={{ width: "100%", height: "100%", objectFit: "cover", display: isCameraEnabled ? "block" : "none" }}
          />
          {!isCameraEnabled && (
            <span className="text-light" style={{ fontSize: ".8rem" }}>
              Camera preview unavailable
            </span>
          )}
        </div>
      </div>

      <div className="alert alert-info d-flex justify-content-between align-items-center" style={{ fontSize: ".85rem" }}>
        <span>This test is running in full screen. Attempt count is recorded and the test auto-submits when time ends.</span>
        <span className="fw-semibold">Max questions: {selectedAssessment?.questionCount || 20}</span>
      </div>

      {fullscreenWarning && (
        <div className="alert alert-warning d-flex justify-content-between align-items-center" style={{ fontSize: ".85rem" }}>
          <span>
            {fullscreenExitCount > 1
              ? "You have exited full screen multiple times. Repeated exits may lead to submission of your test."
              : "You have exited full screen. Please return to continue the assessment."}
          </span>
          <button type="button" className="btn btn-sm btn-outline-dark" onClick={returnToFullscreen}>
            Return to Full Screen
          </button>
        </div>
      )}

      {activeViolation && violationSecondsLeft > 0 && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center" style={{ fontSize: ".85rem" }}>
          <span>
            {activeViolation === "fullscreen"
              ? `Full screen is off. Return to full screen within ${violationSecondsLeft}s or your assessment will auto-submit.`
              : activeViolation === "camera"
                ? `Camera is off. Enable camera within ${violationSecondsLeft}s or your assessment will auto-submit.`
                : `AI monitoring flagged critical behavior. Resolve within ${violationSecondsLeft}s or your assessment will auto-submit.`}
          </span>
          {activeViolation === "camera" ? (
            <button
              type="button"
              className="btn btn-sm btn-outline-light"
              onClick={requestCameraAccess}
              disabled={isRequestingCamera}
            >
              Enable Camera
            </button>
          ) : activeViolation === "fullscreen" ? (
            <button type="button" className="btn btn-sm btn-outline-light" onClick={returnToFullscreen}>
              Return Full Screen
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-outline-light"
              onClick={() => setAiAttentionReason("")}
            >
              Re-check AI
            </button>
          )}
        </div>
      )}

      {aiAttentionReason && (
        <div className="alert alert-warning" style={{ fontSize: ".84rem" }}>
          AI proctoring alert: {aiAttentionReason.replaceAll("-", " ")}. This attempt may be marked for manual review.
        </div>
      )}

      {questions.length === 0 ? (
        <div className="card-section text-center text-muted py-5">
          This assessment has no questions yet.
        </div>
      ) : isProgramming ? (
        /* Programming assessment */
        <div className="card-section">
          <h6 className="fw-bold mb-3">Programming Challenge</h6>
          <div className="mb-3 p-3" style={{ background: "#f8f9fc", borderRadius: 8 }}>
            <p className="fw-semibold mb-1">{selectedProgrammingQuestion?.question || "Programming problem"}</p>
            <p className="text-muted mb-2" style={{ fontSize: ".85rem" }}>
              Use the sample test cases to test your code before submitting.
            </p>

            <h6 className="fw-semibold mt-3 mb-2">Sample Test Cases</h6>
            {fallbackOpenTestCases.length > 0 ? (
              <div className="d-flex flex-column gap-2">
                {fallbackOpenTestCases.map((item, index) => (
                  <div key={`sample-${index}`} className="p-2 rounded" style={{ background: "#eef0f7", fontSize: ".85rem" }}>
                    <div><strong>Input:</strong> {item.input || "(empty)"}</div>
                    <div><strong>Output:</strong> {item.output || "(empty)"}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted mb-0" style={{ fontSize: ".85rem" }}>No sample test cases configured.</p>
            )}

            <h6 className="fw-semibold mt-3 mb-1">Expected Output Format</h6>
            <p className="mb-0" style={{ fontSize: ".85rem" }}>
              {selectedProgrammingQuestion?.expectedOutput
                ? `Print output matching: ${selectedProgrammingQuestion.expectedOutput}`
                : "Print output exactly as expected by the problem statement."}
            </p>
          </div>

          <div className="d-flex justify-content-end mb-2">
            <select
              className="form-select form-select-sm"
              style={{ maxWidth: 180 }}
              value={programmingLanguage}
              onChange={(e) => handleProgrammingLanguageChange(e.target.value)}
              disabled={isRunningCode || isSubmittingCode || submitting}
            >
              {PROGRAMMING_LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <label className="form-label fw-semibold mt-2">Your Solution</label>
          <textarea
            className="form-control font-monospace"
            rows={12}
            placeholder="Write your code here..."
            value={programmingCode}
            onChange={(e) => setProgrammingCode(e.target.value)}
            style={{ fontSize: ".88rem" }}
            disabled={isRunningCode || isSubmittingCode || submitting}
          />

          <div className="d-flex gap-2 mt-3">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={handleRunCode}
              disabled={isRunningCode || isSubmittingCode || isFinishingAssessment || submitting}
            >
              {isRunningCode ? "Running..." : "Run Code"}
            </button>
            <button
              type="button"
              className="btn btn-ll"
              onClick={handleSubmitCode}
              disabled={isSubmittingCode || isRunningCode || isFinishingAssessment || submitting || !programmingCode.trim()}
            >
              {isSubmittingCode ? "Submitting..." : "Submit Code"}
            </button>
          </div>

          <div className="mt-3 p-3 rounded" style={{ background: "#f8f9fc" }}>
            <h6 className="fw-semibold mb-2">Run Code Output</h6>
            {codeExecutionError && <div className="alert alert-danger mb-2">{codeExecutionError}</div>}

            {runResult ? (
              <>
                <p className="text-muted mb-2" style={{ fontSize: ".85rem" }}>
                  {runResult.passedCount} / {runResult.totalCount} sample test cases passed
                </p>
                {(runResult.testCaseResults || []).map((item, index) => (
                  <div key={`run-case-${index}`} className="p-2 rounded mb-2" style={{ background: "#fff", border: `1px solid ${item.passed ? "#7ad9a7" : "#f0a5a5"}`, fontSize: ".84rem" }}>
                    <div><strong>Input:</strong> {item.input || "(empty)"}</div>
                    <div><strong>Expected Output:</strong> {item.expectedOutput || "(empty)"}</div>
                    <div><strong>User Output:</strong> {String(item.userOutput || "").trim() || "(empty)"}</div>
                    <div><strong>Status:</strong> {item.passed ? "Pass" : "Fail"}</div>
                  </div>
                ))}
              </>
            ) : (
              !codeExecutionError && <p className="text-muted mb-0">Click Run Code to test against sample test cases.</p>
            )}

            {programmingSummary && (
              <div className="mt-2 alert alert-info mb-0" style={{ fontSize: ".84rem" }}>
                {passedCount} / {totalCount} test cases passed (open + hidden). Hidden case details are not shown.
              </div>
            )}

            {testResults.length > 0 && (
              <div className="mt-2">
                {testResults.map((item, index) => (
                  <div
                    key={`submit-result-${index}`}
                    className="p-2 rounded mb-2"
                    style={{
                      background: item.passed ? "rgba(6, 214, 160, 0.12)" : "rgba(239, 71, 111, 0.12)",
                      border: `1px solid ${item.passed ? "#7ad9a7" : "#f0a5a5"}`,
                      fontSize: ".84rem"
                    }}
                  >
                    <div><strong>Input:</strong> {item.input || "(empty)"}</div>
                    <div><strong>Expected Output:</strong> {item.expectedOutput || "(empty)"}</div>
                    <div><strong>User Output:</strong> {String(item.userOutput || "").trim() || "(empty)"}</div>
                    <div><strong>Status:</strong> {item.passed ? "Pass" : "Fail"}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* MCQ assessment */
        <div>
          {showMcqLevelTags ? (
            mcqQuestionGroups.map((group) => (
              <div key={group.label} className="mb-3">
                <div className="fw-semibold mb-2" style={{ fontSize: ".92rem" }}>Level: {group.label}</div>
                {group.items.map((q, idx) => {
                  const questionIndex = questions.findIndex((item) => String(item._id) === String(q._id));
                  return (
                    <div key={q._id} className="card-section mb-3">
                      <p className="fw-semibold mb-3">
                        <span className="badge me-2" style={{ background: "var(--ll-primary)", color: "#fff" }}>{questionIndex + 1}</span>
                        {q.question}
                      </p>
                      <div className="d-flex flex-column gap-2">
                        {(q.options || []).map((opt, oIdx) => (
                          <label
                            key={oIdx}
                            className="d-flex align-items-center gap-2 p-2 rounded"
                            style={{
                              cursor: "pointer",
                              background: answers[String(q._id)] === opt ? "rgba(79,110,247,.1)" : "#f8f9fc",
                              border: answers[String(q._id)] === opt ? "1.5px solid var(--ll-primary)" : "1.5px solid transparent",
                              transition: "all .15s"
                            }}
                          >
                            <input
                              type="radio"
                              name={`q-${questionIndex}`}
                              value={opt}
                              checked={answers[String(q._id)] === opt}
                              onChange={() => selectAnswer(q._id, opt)}
                              className="form-check-input mt-0"
                            />
                            {opt}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          ) : (
            questions.map((q, idx) => (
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
                        background: answers[String(q._id)] === opt ? "rgba(79,110,247,.1)" : "#f8f9fc",
                        border: answers[String(q._id)] === opt ? "1.5px solid var(--ll-primary)" : "1.5px solid transparent",
                        transition: "all .15s"
                      }}
                    >
                      <input
                        type="radio"
                        name={`q-${idx}`}
                        value={opt}
                        checked={answers[String(q._id)] === opt}
                        onChange={() => selectAnswer(q._id, opt)}
                        className="form-check-input mt-0"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {!isProgramming && (
        <div className="d-flex justify-content-end mt-3">
          <button
            className="btn btn-ll px-4"
            onClick={submitQuiz}
            disabled={isUploadingVideo || !isCameraEnabled || submitting || Object.keys(answers).length < questions.length}
          >
            {submitting ? <span className="spinner-border spinner-border-sm me-1" /> : null}
            {isUploadingVideo ? "Uploading Video..." : "Submit Assessment"}
          </button>
        </div>
      )}
    </DashboardLayout>
    );
  }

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
          {result?.passed ? "Submission recorded. Credits are pending review by the Credits Team." : "Submission recorded. Keep practicing and try to improve your score."}
        </p>

        {result?.programmingSummary && (
          <div className="alert alert-light border text-start mb-3" style={{ fontSize: ".9rem" }}>
            <div className="fw-semibold mb-1">Programming Submission Summary</div>
            <div>{result.programmingSummary.passedCount} / {result.programmingSummary.totalCount} test cases passed</div>
            <div>Open: {result.programmingSummary.openTestCasesPassed}/{result.programmingSummary.openTestCasesTotal} | Hidden: {result.programmingSummary.hiddenTestCasesPassed}/{result.programmingSummary.hiddenTestCasesTotal}</div>
          </div>
        )}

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
              <div className="fw-bold" style={{ color: "var(--ll-primary)" }}>{result?.reviewStatus === "approved" ? `+${result?.creditsAwarded || 0}` : result?.requestedCredits || 0}</div>
              <small className="text-muted">{result?.reviewStatus === "approved" ? "Credits" : "Requested"}</small>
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

        {result?.aiReviewRequired && (
          <div className="alert alert-warning" style={{ fontSize: ".85rem" }}>
            AI proctoring flagged this attempt for manual verification by the review team.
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
