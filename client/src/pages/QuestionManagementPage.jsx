import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { facultyService } from "../services/facultyService";

const navItems = [
  { label: "Dashboard", path: "/faculty/dashboard" },
  { label: "Question Bank", path: "/faculty/questions" },
  { label: "Leaderboard", path: "/leaderboard" }
];

const normalizeCategory = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const formatCategory = (value = "") =>
  normalizeCategory(value)
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const SECTION_SKILLS = {
  programming: {
    label: "Programming",
    category: "programming",
    skills: ["C", "Java", "Python", "C++"]
  },
  aptitude: {
    label: "Aptitude",
    category: "aptitude",
    skills: [
      "Percentage",
      "Profit and Loss",
      "Time and Work",
      "Time, Speed and Distance",
      "Ratio and Proportion",
      "Average",
      "Simple Interest",
      "Compound Interest",
      "Alligation and Mixture",
      "Number System"
    ]
  },
  core_subject: {
    label: "Core Subjects",
    category: "core subjects",
    skills: ["Operating System", "Computer Networks", "DBMS", "Data Structures", "OOPs", "Software Engineering"]
  },
  web: {
    label: "Web Development",
    category: "development skills",
    skills: ["HTML", "CSS", "JavaScript", "React", "Node.js", "Express.js", "MongoDB", "REST API"]
  },
  cloud: {
    label: "Cloud Computing",
    category: "development skills",
    skills: ["Cloud Basics", "AWS Basics", "Azure Basics", "Google Cloud Basics", "Firebase", "Cloud Deployment", "Serverless Architecture"]
  }
};

const LANGUAGE_OPTIONS = {
  programming: ["java", "python", "cpp", "javascript", "sql", "generic"],
  core_subject: ["operating_systems", "computer_networks", "dbms", "generic"],
  aptitude: ["generic"],
  web: ["javascript", "generic"],
  cloud: ["generic"]
};

const SKILL_CATEGORIES = [
  { value: "programming", label: "Programming" },
  { value: "aptitude", label: "Aptitude" },
  { value: "core subjects", label: "Core Subjects" },
  { value: "development skills", label: "Developmental Skill" }
];

const getCategoryFromSection = (section) => SECTION_SKILLS[section]?.category || section;

const resolveSectionFromAssessment = (assessment) => {
  const questionSection = assessment?.questions?.[0]?.section;
  if (questionSection) return questionSection;

  const skillCategory = normalizeCategory(assessment?.skill?.category || "");
  if (skillCategory === "core subjects") return "core_subject";
  if (skillCategory === "aptitude") return "aptitude";
  if (skillCategory === "programming") return "programming";
  if (skillCategory === "cloud") return "cloud";
  if (skillCategory === "web" || skillCategory === "development skills") return "web";
  return "programming";
};

const normalizeSkillName = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[.+]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const defaultQuestion = {
  question: "",
  section: "programming",
  skillName: "",
  topic: "",
  language: "generic",
  skillId: "",
  level: 1,
  options: "",
  correctAnswer: "",
  questionType: "mcq",
  openTestCasesText: "",
  hiddenTestCasesText: ""
};

const defaultSkill = {
  name: "",
  category: "programming",
  concepts: "",
  notes: "",
  resourceLinksText: ""
};

const DEFAULT_QUESTION_COUNT = 10;
const MAX_QUESTION_COUNT = 20;

const parseTestCasesText = (value = "") => {
  const text = String(value || "").trim();
  if (!text) return [];

  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed)) {
    throw new Error("Test cases must be a JSON array.");
  }

  return parsed
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      input: String(item.input ?? "").trim(),
      output: String(item.output ?? "").trim()
    }))
    .filter((item) => item.input || item.output);
};

const defaultAssessment = {
  section: "programming",
  skill: "",
  title: "",
  level: 1,
  addLevels: false,
  levelsText: "",
  creditPoints: 0,
  assessmentType: "mcq",
  passPercentage: 80,
  questionCount: DEFAULT_QUESTION_COUNT,
  timeLimitMinutes: 30,
  isActive: true,
  questionIds: []
};

const defaultBuilderQuestion = {
  question: "",
  options: "",
  correctAnswer: "",
  inputFormat: "",
  outputFormat: "",
  constraints: "",
  sampleInput: "",
  sampleOutput: "",
  visibleTestCasesText: "",
  hiddenTestCasesText: ""
};

const QuestionManagementPage = () => {
  const [activeTab, setActiveTab] = useState("question-bank");
  const [questionForm, setQuestionForm] = useState(defaultQuestion);
  const [editingQuestionId, setEditingQuestionId] = useState("");
  const [questions, setQuestions] = useState([]);
  const [skills, setSkills] = useState([]);
  const [skillCategoryFilter, setSkillCategoryFilter] = useState("All");
  const [skillForm, setSkillForm] = useState(defaultSkill);
  const [editingSkillId, setEditingSkillId] = useState("");
  const [assessmentForm, setAssessmentForm] = useState(defaultAssessment);
  const [assessments, setAssessments] = useState([]);
  const [editingAssessmentId, setEditingAssessmentId] = useState("");
  const [builderStep, setBuilderStep] = useState(1);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [draftQuestions, setDraftQuestions] = useState([]);
  const [builderQuestionForm, setBuilderQuestionForm] = useState(defaultBuilderQuestion);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterTopic, setFilterTopic] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterLevel, setFilterLevel] = useState("");
  const [filterSearch, setFilterSearch] = useState("");

  const selectableSkills = useMemo(() => {
    const configured = SECTION_SKILLS[questionForm.section]?.skills || [];
    const byName = new Map(skills.map((item) => [normalizeSkillName(item.name), item]));
    return configured.map((name) => ({
      name,
      record: byName.get(normalizeSkillName(name)) || null
    }));
  }, [skills, questionForm.section]);

  const skillCategoryOptions = useMemo(
    () => ["All", ...new Set(skills.map((s) => formatCategory(s.category)).filter(Boolean))],
    [skills]
  );

  const filteredSkills = useMemo(
    () => (skillCategoryFilter === "All"
      ? skills
      : skills.filter((s) => formatCategory(s.category) === skillCategoryFilter)),
    [skills, skillCategoryFilter]
  );
  const filteredAssessmentQuestions = useMemo(
    () => questions.filter(
      (item) => {
        if (item.questionType !== assessmentForm.assessmentType) return false;
        if (assessmentForm.assessmentType === "programming") {
          return Number(item.level || assessmentForm.level) === Number(assessmentForm.level);
        }
        return true;
      }
    ),
    [questions, assessmentForm.assessmentType, assessmentForm.level]
  );

  const setupSkills = useMemo(() => {
    const targetCategory = normalizeCategory(getCategoryFromSection(assessmentForm.section));
    return skills.filter((item) => normalizeCategory(item.category) === targetCategory);
  }, [assessmentForm.section, skills]);

  const hasOptionalMcqLevels = assessmentForm.assessmentType === "mcq" && assessmentForm.addLevels;

  const parsedAssessmentLevels = useMemo(() => {
    if (!hasOptionalMcqLevels) return [];
    return [...new Set(
      String(assessmentForm.levelsText || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    )];
  }, [assessmentForm.levelsText, hasOptionalMcqLevels]);

  const filterTopicOptions = useMemo(() => {
    const pool = filterSection ? questions.filter((q) => q.section === filterSection) : questions;
    return [...new Set(pool.map((q) => q.topic).filter(Boolean))].sort();
  }, [filterSection, questions]);

  const displayedQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (filterSection && q.section !== filterSection) return false;
      if (filterTopic && q.topic !== filterTopic) return false;
      if (filterType && q.questionType !== filterType) return false;
      if (filterLevel && Number(q.level || 1) !== Number(filterLevel)) return false;
      if (filterSearch && !q.question.toLowerCase().includes(filterSearch.toLowerCase())) return false;
      return true;
    });
  }, [questions, filterSection, filterTopic, filterType, filterLevel, filterSearch]);

  const levelCountBySkill = useMemo(() => {
    const map = {};
    questions.forEach((q) => {
      const key = q.topic || "";
      if (!key) return;
      if (!map[key]) map[key] = {};
      const lv = Number(q.level || 1);
      map[key][lv] = (map[key][lv] || 0) + 1;
    });
    return map;
  }, [questions]);

  const showMsg = (msg, isErr = false) => {
    if (isErr) {
      setError(msg);
      setMessage("");
    } else {
      setMessage(msg);
      setError("");
    }
    setTimeout(() => {
      setMessage("");
      setError("");
    }, 4000);
  };

  const fetchAll = async () => {
    try {
      const [qRes, sRes, aRes] = await Promise.all([
        facultyService.getQuestions(),
        facultyService.getSkills(),
        facultyService.getAssessments()
      ]);
      setQuestions(qRes.data || []);
      setSkills(sRes.data || []);
      setAssessments(aRes.data || []);
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    if (activeTab === "skills") {
      setSkillCategoryFilter("All");
    }
  }, [activeTab]);

  useEffect(() => {
    setQuestionForm((prev) => {
      const selectedSkillStillValid = selectableSkills.some((item) => item.name === prev.skillName);
      if (selectedSkillStillValid) return prev;
      return {
        ...prev,
        skillName: "",
        skillId: "",
        topic: "",
        language: (LANGUAGE_OPTIONS[prev.section] || ["generic"])[0]
      };
    });
  }, [selectableSkills]);

  const resetQuestionForm = () => {
    setQuestionForm(defaultQuestion);
    setEditingQuestionId("");
  };

  const resolveSkillForQuestion = async (section, skillName) => {
    const normalizedName = normalizeSkillName(skillName);
    const existing = skills.find((item) => normalizeSkillName(item.name) === normalizedName);

    if (existing) return existing;

    const created = await facultyService.createSkill({
      name: skillName,
      category: getCategoryFromSection(section),
      resources: []
    });

    const createdSkill = created?.data;
    if (createdSkill?._id) {
      setSkills((prev) => [createdSkill, ...prev]);
      return createdSkill;
    }

    const refreshed = await facultyService.getSkills();
    const latestSkills = refreshed?.data || [];
    setSkills(latestSkills);

    const resolvedSkill = latestSkills.find((item) => normalizeSkillName(item.name) === normalizedName);
    if (!resolvedSkill) {
      throw new Error("Unable to resolve selected skill. Please try again.");
    }

    return resolvedSkill;
  };

  const saveQuestion = async (e) => {
    e.preventDefault();
    if (!questionForm.skillName) {
      showMsg("Please select a skill before adding the question.", true);
      return;
    }

    try {
      const openTestCases = questionForm.questionType === "programming"
        ? parseTestCasesText(questionForm.openTestCasesText)
        : [];
      const hiddenTestCases = questionForm.questionType === "programming"
        ? parseTestCasesText(questionForm.hiddenTestCasesText)
        : [];

      const resolvedSection = questionForm.section;
      const selectedSkill = await resolveSkillForQuestion(resolvedSection, questionForm.skillName);
      const payload = {
        ...questionForm,
        section: resolvedSection,
        topic: selectedSkill.name,
        skillId: selectedSkill._id,
        language: "generic",
        category: getCategoryFromSection(resolvedSection),
        level: Number(questionForm.level) || 1,
        correctAnswer: questionForm.questionType === "programming" ? "codesubmission" : questionForm.correctAnswer,
        options: questionForm.questionType === "mcq"
          ? questionForm.options.split(",").map((item) => item.trim()).filter(Boolean)
          : [],
        openTestCases,
        hiddenTestCases
      };

      if (editingQuestionId) {
        await facultyService.updateQuestion(editingQuestionId, payload);
        showMsg("Question updated successfully.");
      } else {
        await facultyService.addQuestion(payload);
        showMsg("Question added successfully.");
      }
      resetQuestionForm();
      fetchAll();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const startEditQuestion = (question) => {
    const matchedSkill = skills.find((item) => item.name === question.topic);
    setEditingQuestionId(question._id);
    setQuestionForm({
      question: question.question,
      section: question.section,
      skillName: question.topic,
      topic: question.topic,
      language: question.language || "generic",
      skillId: matchedSkill?._id || "",
      level: Number(question.level) || 1,
      options: (question.options || []).join(", "),
      correctAnswer: question.correctAnswer,
      questionType: question.questionType,
      openTestCasesText: JSON.stringify(question.openTestCases || [], null, 2),
      hiddenTestCasesText: JSON.stringify(question.hiddenTestCases || [], null, 2)
    });
    setActiveTab("question-bank");
  };

  const removeQuestion = async (id) => {
    if (!window.confirm("Delete this question?")) return;
    try {
      await facultyService.deleteQuestion(id);
      showMsg("Question deleted.");
      if (editingQuestionId === id) {
        resetQuestionForm();
      }
      setAssessmentForm((prev) => ({
        ...prev,
        questionIds: prev.questionIds.filter((item) => item !== id)
      }));
      fetchAll();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const buildSkillResources = (value = "") => {
    return String(value)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((url, index) => ({
        title: `Resource ${index + 1}`,
        url,
        type: "study_material"
      }));
  };

  const resetSkillForm = () => {
    setSkillForm(defaultSkill);
    setEditingSkillId("");
  };

  const startEditSkill = (skill) => {
    setEditingSkillId(skill._id);
    setSkillForm({
      name: skill.name || "",
      category: skill.category || "programming",
      concepts: skill.concepts || "",
      notes: skill.notes || "",
      resourceLinksText: (skill.resources || []).map((item) => item.url).filter(Boolean).join("\n")
    });
  };

  const addSkill = async (e) => {
    e.preventDefault();

    const payload = {
      name: skillForm.name,
      category: skillForm.category,
      concepts: skillForm.concepts,
      notes: skillForm.notes,
      resources: buildSkillResources(skillForm.resourceLinksText)
    };

    try {
      if (editingSkillId) {
        await facultyService.updateSkill(editingSkillId, payload);
        showMsg("Skill content updated successfully.");
      } else {
        await facultyService.createSkill(payload);
        showMsg("Skill created successfully.");
      }

      resetSkillForm();
      fetchAll();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const deleteSkill = async (id) => {
    if (!window.confirm("Delete this skill and its assessments?")) return;
    try {
      await facultyService.deleteSkill(id);
      showMsg("Skill deleted.");
      fetchAll();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const getDraftQuestionPayload = (draft) => {
    if (assessmentForm.assessmentType === "mcq") {
      const options = String(draft.options || "").split(",").map((item) => item.trim()).filter(Boolean);
      if (!draft.question.trim()) throw new Error("Question text is required.");
      if (options.length < 2) throw new Error("MCQ requires at least 2 options.");
      if (!String(draft.correctAnswer || "").trim()) throw new Error("Correct answer is required for MCQ.");
      return {
        question: draft.question.trim(),
        options,
        correctAnswer: draft.correctAnswer.trim(),
        questionType: "mcq",
        openTestCases: [],
        hiddenTestCases: []
      };
    }

    if (!draft.question.trim()) throw new Error("Problem statement is required.");
    if (!draft.inputFormat.trim()) throw new Error("Input format is required.");
    if (!draft.outputFormat.trim()) throw new Error("Output format is required.");
    if (!draft.constraints.trim()) throw new Error("Constraints are required.");

    const openTestCases = parseTestCasesText(draft.visibleTestCasesText);
    const hiddenTestCases = parseTestCasesText(draft.hiddenTestCasesText);
    if (openTestCases.length < 1 || hiddenTestCases.length < 1) {
      throw new Error("Programming question requires at least 1 visible and 1 hidden test case.");
    }

    return {
      question: draft.question.trim(),
      questionType: "programming",
      correctAnswer: "codesubmission",
      inputFormat: draft.inputFormat.trim(),
      outputFormat: draft.outputFormat.trim(),
      constraints: draft.constraints.trim(),
      sampleTestCaseInput: draft.sampleInput,
      expectedOutput: draft.sampleOutput,
      options: [],
      openTestCases,
      hiddenTestCases
    };
  };

  const startAssessmentBuilder = (e) => {
    e.preventDefault();
    const desiredQuestionCount = Number(assessmentForm.questionCount);
    if (!assessmentForm.skill) {
      showMsg("Please select a skill.", true);
      return;
    }
    if (!String(assessmentForm.title || "").trim()) {
      showMsg("Assessment title is required.", true);
      return;
    }
    if (!Number.isInteger(desiredQuestionCount) || desiredQuestionCount <= 0) {
      showMsg("Number of Questions must be a positive integer.", true);
      return;
    }
    if (desiredQuestionCount > MAX_QUESTION_COUNT) {
      showMsg(`Number of Questions cannot exceed ${MAX_QUESTION_COUNT}.`, true);
      return;
    }
    if (assessmentForm.assessmentType === "programming" && (!Number.isInteger(Number(assessmentForm.level)) || Number(assessmentForm.level) < 1)) {
      showMsg("Level is required for programming assessments.", true);
      return;
    }
    if (hasOptionalMcqLevels && parsedAssessmentLevels.length === 0) {
      showMsg("Add at least one level label (for example: Easy, Medium, Hard) or turn off Add Levels.", true);
      return;
    }

    setDraftQuestions(Array.from({ length: desiredQuestionCount }, () => null));
    setCurrentQuestionIndex(0);
    setBuilderQuestionForm(defaultBuilderQuestion);
    setBuilderStep(2);
  };

  const saveCurrentDraftQuestion = (goNext = true) => {
    try {
      const payload = getDraftQuestionPayload(builderQuestionForm);
      const nextDrafts = [...draftQuestions];
      nextDrafts[currentQuestionIndex] = payload;
      setDraftQuestions(nextDrafts);

      if (goNext && currentQuestionIndex < nextDrafts.length - 1) {
        const nextIndex = currentQuestionIndex + 1;
        setCurrentQuestionIndex(nextIndex);
        setBuilderQuestionForm(nextDrafts[nextIndex] || defaultBuilderQuestion);
      }
      showMsg(`Saved Question ${currentQuestionIndex + 1}.`);
      return true;
    } catch (err) {
      showMsg(err.message, true);
      return false;
    }
  };

  const goToDraftQuestion = (index) => {
    if (index < 0 || index >= draftQuestions.length) return;
    setCurrentQuestionIndex(index);
    setBuilderQuestionForm(draftQuestions[index] || defaultBuilderQuestion);
  };

  const createAssessment = async () => {
    const validCurrent = saveCurrentDraftQuestion(false);
    if (!validCurrent) return;

    const allDrafts = [...draftQuestions];
    allDrafts[currentQuestionIndex] = getDraftQuestionPayload(builderQuestionForm);
    const missing = allDrafts.findIndex((item) => !item);
    if (missing >= 0) {
      showMsg(`Question ${missing + 1} is not completed yet.`, true);
      return;
    }

    const selectedSkill = skills.find((item) => String(item._id) === String(assessmentForm.skill));
    if (!selectedSkill) {
      showMsg("Selected skill could not be resolved.", true);
      return;
    }

    try {
      const createdQuestions = [];
      for (const questionItem of allDrafts) {
        const createPayload = {
          ...questionItem,
          section: assessmentForm.section,
          topic: selectedSkill.name,
          skillId: selectedSkill._id,
          language: "generic",
          level: Number(assessmentForm.level) || 1,
          category: getCategoryFromSection(assessmentForm.section)
        };
        const created = await facultyService.addQuestion(createPayload);
        createdQuestions.push(created?.data?._id);
      }

      await facultyService.createAssessment({
        skill: assessmentForm.skill,
        title: assessmentForm.title,
        level: assessmentForm.assessmentType === "programming" ? Number(assessmentForm.level) : null,
        levels: hasOptionalMcqLevels ? parsedAssessmentLevels : [],
        creditPoints: Math.max(0, Number(assessmentForm.creditPoints) || 0),
        assessmentType: assessmentForm.assessmentType,
        passPercentage: Number(assessmentForm.passPercentage),
        questionCount: Number(assessmentForm.questionCount),
        timeLimitMinutes: Number(assessmentForm.timeLimitMinutes),
        isActive: assessmentForm.isActive,
        questions: createdQuestions
      });

      showMsg("Assessment and questions created successfully.");
      setAssessmentForm(defaultAssessment);
      setDraftQuestions([]);
      setBuilderQuestionForm(defaultBuilderQuestion);
      setCurrentQuestionIndex(0);
      setBuilderStep(1);
      fetchAll();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  const startEditAssessment = (assessment) => {
    const section = resolveSectionFromAssessment(assessment);
    setEditingAssessmentId(assessment._id);
    setAssessmentForm({
      section,
      skill: String(assessment?.skill?._id || ""),
      title: assessment.title || "",
      level: Number(assessment.level || 1),
      addLevels: Array.isArray(assessment.levels) && assessment.levels.length > 0,
      levelsText: Array.isArray(assessment.levels) ? assessment.levels.join(", ") : "",
      creditPoints: Number(assessment.creditPoints || 0),
      assessmentType: assessment.assessmentType || "mcq",
      passPercentage: Number(assessment.passPercentage || 80),
      questionCount: Number(assessment.questionCount || (assessment.questions || []).length || DEFAULT_QUESTION_COUNT),
      timeLimitMinutes: Number(assessment.timeLimitMinutes || 30),
      isActive: Boolean(assessment.isActive),
      questionIds: (assessment.questions || []).map((item) => String(item?._id || item)).filter(Boolean)
    });
    setBuilderStep(1);
    setDraftQuestions([]);
    setCurrentQuestionIndex(0);
    setBuilderQuestionForm(defaultBuilderQuestion);
  };

  const cancelEditAssessment = () => {
    setEditingAssessmentId("");
    setAssessmentForm(defaultAssessment);
  };

  const toggleAssessmentQuestion = (questionId) => {
    setAssessmentForm((prev) => {
      const id = String(questionId);
      const exists = prev.questionIds.includes(id);
      const nextQuestionIds = exists
        ? prev.questionIds.filter((item) => item !== id)
        : [...prev.questionIds, id];
      return { ...prev, questionIds: nextQuestionIds };
    });
  };

  const saveAssessmentChanges = async () => {
    if (!editingAssessmentId) return;

    const requestedCount = Number(assessmentForm.questionCount);
    if (!Number.isInteger(requestedCount) || requestedCount < 1 || requestedCount > MAX_QUESTION_COUNT) {
      showMsg(`Number of Questions must be between 1 and ${MAX_QUESTION_COUNT}.`, true);
      return;
    }
    if (assessmentForm.questionIds.length !== requestedCount) {
      showMsg(`Please select exactly ${requestedCount} question${requestedCount > 1 ? "s" : ""}.`, true);
      return;
    }

    try {
      const payload = {
        title: assessmentForm.title,
        questionCount: requestedCount,
        questions: assessmentForm.questionIds,
        creditPoints: Number(assessmentForm.creditPoints) || 0,
        passPercentage: Number(assessmentForm.passPercentage) || 80,
        timeLimitMinutes: Number(assessmentForm.timeLimitMinutes) || 30,
        isActive: Boolean(assessmentForm.isActive),
        levels: hasOptionalMcqLevels ? parsedAssessmentLevels : []
      };
      await facultyService.updateAssessment(editingAssessmentId, payload);
      showMsg("Assessment updated successfully.");
      cancelEditAssessment();
      fetchAll();
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  return (
    <DashboardLayout title="Faculty Question Bank" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {message && <div className="alert alert-success mb-3">{message}</div>}

      <ul className="nav nav-tabs mb-4">
        {["question-bank", "skills"].map((key) => (
          <li key={key} className="nav-item">
            <button className={`nav-link${activeTab === key ? " active" : ""}`} onClick={() => setActiveTab(key)}>
              {key === "question-bank" ? "Faculty Question Bank" : "Skills"}
            </button>
          </li>
        ))}
      </ul>

      {activeTab === "question-bank" && (
        <div className="row g-4">
          <div className="col-12 col-xl-5">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">{editingQuestionId ? "Edit Question" : "Add Question"}</h6>
                  {editingQuestionId && <button className="btn btn-sm btn-outline-secondary" onClick={resetQuestionForm}>Cancel</button>}
                </div>
                <form onSubmit={saveQuestion}>
                  <div className="mb-3">
                    <label className="form-label">Section</label>
                    <select
                      className="form-select"
                      value={questionForm.section}
                      onChange={(e) => setQuestionForm((prev) => ({ ...prev, section: e.target.value }))}
                    >
                      {Object.entries(SECTION_SKILLS).map(([sectionKey, sectionConfig]) => (
                        <option key={sectionKey} value={sectionKey}>{sectionConfig.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Skill</label>
                    <select
                      className="form-select"
                      value={questionForm.skillName}
                      onChange={(e) => {
                        const selectedName = e.target.value;
                        const selectedSkill = selectableSkills.find((item) => item.name === selectedName)?.record || null;
                        setQuestionForm((prev) => ({
                          ...prev,
                          skillName: selectedName,
                          skillId: selectedSkill?._id || "",
                          topic: selectedName,
                          language: "generic"
                        }));
                      }}
                      required
                    >
                      <option value="">Select skill</option>
                      {selectableSkills.map((skill) => (
                        <option key={`${questionForm.section}-${skill.name}`} value={skill.name}>{skill.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Question</label>
                    <textarea className="form-control" rows={3} value={questionForm.question} onChange={(e) => setQuestionForm((prev) => ({ ...prev, question: e.target.value }))} required />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Question Type</label>
                    <select className="form-select" value={questionForm.questionType} onChange={(e) => setQuestionForm((prev) => ({ ...prev, questionType: e.target.value }))}>
                      <option value="mcq">MCQ</option>
                      <option value="programming">Programming</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Question Level</label>
                    <select className="form-select" value={questionForm.level} onChange={(e) => setQuestionForm((prev) => ({ ...prev, level: e.target.value }))}>
                      {Array.from({ length: 10 }, (_, idx) => idx + 1).map((level) => (
                        <option key={level} value={level}>Level {level}</option>
                      ))}
                    </select>
                  </div>
                  {questionForm.questionType === "mcq" && (
                    <div className="mb-3">
                      <label className="form-label">Options</label>
                      <input className="form-control" value={questionForm.options} onChange={(e) => setQuestionForm((prev) => ({ ...prev, options: e.target.value }))} placeholder="Option A, Option B, Option C, Option D" />
                    </div>
                  )}
                  {questionForm.questionType === "mcq" ? (
                    <div className="mb-4">
                      <label className="form-label">Correct Answer</label>
                      <input className="form-control" value={questionForm.correctAnswer} onChange={(e) => setQuestionForm((prev) => ({ ...prev, correctAnswer: e.target.value }))} required />
                    </div>
                  ) : (
                    <>
                      <div className="mb-3">
                        <label className="form-label">Open Test Cases (JSON)</label>
                        <textarea
                          className="form-control font-monospace"
                          rows={5}
                          value={questionForm.openTestCasesText}
                          onChange={(e) => setQuestionForm((prev) => ({ ...prev, openTestCasesText: e.target.value }))}
                          placeholder={'[{"input":"2 3","output":"5"}]'}
                        />
                      </div>
                      <div className="mb-4">
                        <label className="form-label">Hidden Test Cases (JSON)</label>
                        <textarea
                          className="form-control font-monospace"
                          rows={5}
                          value={questionForm.hiddenTestCasesText}
                          onChange={(e) => setQuestionForm((prev) => ({ ...prev, hiddenTestCasesText: e.target.value }))}
                          placeholder={'[{"input":"10 20","output":"30"}]'}
                        />
                      </div>
                    </>
                  )}
                  <button type="submit" className="btn btn-ll w-100">{editingQuestionId ? "Update Question" : "Add Question"}</button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-7">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="fw-bold mb-0">Question Bank ({displayedQuestions.length} / {questions.length})</h6>
                  {(filterSection || filterTopic || filterType || filterLevel || filterSearch) && (
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => { setFilterSection(""); setFilterTopic(""); setFilterType(""); setFilterLevel(""); setFilterSearch(""); }}>
                      Clear Filters
                    </button>
                  )}
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-md-3">
                    <select className="form-select form-select-sm" value={filterSection} onChange={(e) => { setFilterSection(e.target.value); setFilterTopic(""); }}>
                      <option value="">All Sections</option>
                      {Object.entries(SECTION_SKILLS).map(([sectionKey, sectionConfig]) => (
                        <option key={sectionKey} value={sectionKey}>{sectionConfig.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-3">
                    <select className="form-select form-select-sm" value={filterTopic} onChange={(e) => setFilterTopic(e.target.value)}>
                      <option value="">All Topics</option>
                      {filterTopicOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="col-md-2">
                    <select className="form-select form-select-sm" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                      <option value="">All Types</option>
                      <option value="mcq">MCQ</option>
                      <option value="programming">Programming</option>
                    </select>
                  </div>
                  <div className="col-md-2">
                    <select className="form-select form-select-sm" value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                      <option value="">Lv</option>
                      {Array.from({ length: 10 }, (_, idx) => idx + 1).map((level) => (
                        <option key={level} value={level}>L{level}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-2">
                    <input className="form-control form-control-sm" placeholder="Search..." value={filterSearch} onChange={(e) => setFilterSearch(e.target.value)} />
                  </div>
                </div>
                <div style={{ maxHeight: 510, overflowY: "auto" }}>
                  {displayedQuestions.length === 0 ? (
                    <p className="text-muted">{questions.length === 0 ? "No questions yet." : "No questions match the current filters."}</p>
                  ) : displayedQuestions.map((question) => (
                    <div key={question._id} className="border rounded-3 p-3 mb-3">
                      <div className="d-flex justify-content-between align-items-start gap-3">
                        <div>
                          <div className="d-flex flex-wrap gap-2 mb-2">
                            <span className="badge bg-secondary text-capitalize">{question.section?.replaceAll("_", " ")}</span>
                            <span className="badge bg-light text-dark text-capitalize">Skill: {question.topic}</span>
                            <span className="badge bg-primary">Level {Number(question.level) || 1}</span>
                          </div>
                          <p className="fw-semibold mb-1">{question.question}</p>
                          {question.options?.length > 0 && <p className="small text-muted mb-1">Options: {question.options.join(", ")}</p>}
                          <p className="small text-success mb-1">Correct: {question.correctAnswer}</p>
                          <p className="small text-muted mb-0">Added by: {question.createdBy?.name || "Faculty"}</p>
                        </div>
                        <div className="d-flex gap-2">
                          <button className="btn btn-sm btn-outline-primary" onClick={() => startEditQuestion(question)}>Edit</button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => removeQuestion(question._id)}>Delete</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}


      {activeTab === "skills" && (
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">{editingSkillId ? "Edit Skill Content" : "Add Skill"}</h6>
                  {editingSkillId && (
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={resetSkillForm}>Cancel</button>
                  )}
                </div>
                <form onSubmit={addSkill}>
                  <div className="mb-3">
                    <label className="form-label">Skill Name</label>
                    <input className="form-control" value={skillForm.name} onChange={(e) => setSkillForm((prev) => ({ ...prev, name: e.target.value }))} required />
                  </div>
                  <div className="mb-4">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={skillForm.category} onChange={(e) => setSkillForm((prev) => ({ ...prev, category: e.target.value }))}>
                      {SKILL_CATEGORIES.map((category) => (
                        <option key={category.value} value={category.value}>{category.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Concepts</label>
                    <textarea className="form-control" rows={3} value={skillForm.concepts} onChange={(e) => setSkillForm((prev) => ({ ...prev, concepts: e.target.value }))} placeholder="Add key concepts for this skill" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Notes</label>
                    <textarea className="form-control" rows={3} value={skillForm.notes} onChange={(e) => setSkillForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="Add notes for students" />
                  </div>
                  <div className="mb-4">
                    <label className="form-label">Resources (one URL per line)</label>
                    <textarea className="form-control" rows={3} value={skillForm.resourceLinksText} onChange={(e) => setSkillForm((prev) => ({ ...prev, resourceLinksText: e.target.value }))} placeholder="https://example.com/resource-1" />
                  </div>
                  <button type="submit" className="btn btn-ll w-100">{editingSkillId ? "Update Skill Content" : "Create Skill"}</button>
                </form>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-8">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <h6 className="fw-bold mb-0">Skill Control ({filteredSkills.length} / {skills.length})</h6>
                  <div className="d-flex align-items-center gap-2">
                    <select
                      className="form-select form-select-sm"
                      style={{ maxWidth: 260 }}
                      value={skillCategoryFilter}
                      onChange={(e) => setSkillCategoryFilter(e.target.value)}
                    >
                      {skillCategoryOptions.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                    {skillCategoryFilter !== "All" && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setSkillCategoryFilter("All")}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <p className="small text-muted mb-3">
                  Showing category: <strong>{skillCategoryFilter}</strong>
                  <span className="ms-2 text-muted" style={{ fontSize: "0.75rem" }}>
                    Badges: <span className="badge bg-success">L#:N</span> adequate &nbsp;
                    <span className="badge bg-warning text-dark">L#:N</span> partial &nbsp;
                    <span className="badge bg-light text-secondary border">L#:0</span> none
                  </span>
                </p>
                <div className="row g-3">
                  {filteredSkills.map((skill) => (
                    <div key={skill._id} className="col-12">
                      <div className="border rounded-3 p-3 d-flex flex-column gap-2">
                        <div className="d-flex justify-content-between align-items-start gap-3">
                          <div>
                            <h6 className="fw-semibold mb-1">{skill.name}</h6>
                            <span className="badge bg-primary">{formatCategory(skill.category)}</span>
                            <p className="small text-muted mt-2 mb-0">
                              {(skill.concepts || skill.notes || (skill.resources || []).length > 0)
                                ? "Learning content available"
                                : "No learning content yet"}
                            </p>
                          </div>
                          <div className="d-flex gap-2">
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => startEditSkill(skill)}>Edit Content</button>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteSkill(skill._id)}>Delete</button>
                          </div>
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                          {Array.from({ length: 10 }, (_, i) => i + 1).map((lv) => {
                            const cnt = (levelCountBySkill[skill.name] || {})[lv] || 0;
                            return (
                              <span
                                key={lv}
                                className={`badge ${cnt >= MAX_QUESTION_COUNT ? "bg-success" : cnt > 0 ? "bg-warning text-dark" : "bg-light text-secondary border"}`}
                                title={`Level ${lv}: ${cnt} question${cnt !== 1 ? "s" : ""}`}
                              >
                                L{lv}: {cnt}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "question-bank" && (
        <div className="row g-4">
          <div className="col-12 col-xl-5">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Step 1: Assessment Setup</h6>
                  {editingAssessmentId ? (
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={cancelEditAssessment}>
                      Cancel Edit
                    </button>
                  ) : null}
                </div>

                <div className="border rounded-3 p-2 mb-3" style={{ maxHeight: 200, overflowY: "auto" }}>
                  <div className="small text-muted mb-2">Existing Assessments ({assessments.length})</div>
                  {assessments.length === 0 ? (
                    <div className="small text-muted">No assessments created yet.</div>
                  ) : (
                    assessments.map((assessment) => (
                      <div key={assessment._id} className="d-flex justify-content-between align-items-center py-1 border-bottom">
                        <div>
                          <div className="fw-semibold small">{assessment.title}</div>
                          <div className="small text-muted">{assessment.skill?.name || "Skill"} • {assessment.assessmentType.toUpperCase()} {assessment.level ? `• L${assessment.level}` : ""}</div>
                        </div>
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => startEditAssessment(assessment)}>
                          Edit
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={startAssessmentBuilder}>
                  <div className="mb-3">
                    <label className="form-label">Section</label>
                    <select
                      className="form-select"
                      value={assessmentForm.section}
                      onChange={(e) => setAssessmentForm((prev) => ({ ...prev, section: e.target.value, skill: "" }))}
                      disabled={Boolean(editingAssessmentId)}
                      required
                    >
                      {Object.entries(SECTION_SKILLS).map(([sectionKey, sectionConfig]) => (
                        <option key={sectionKey} value={sectionKey}>{sectionConfig.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Skill</label>
                    <select className="form-select" value={assessmentForm.skill} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, skill: e.target.value }))} disabled={Boolean(editingAssessmentId)} required>
                      <option value="">Select a skill</option>
                      {setupSkills.map((skill) => <option key={skill._id} value={skill._id}>{skill.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Assessment Title</label>
                    <input className="form-control" value={assessmentForm.title} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, title: e.target.value }))} required />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-md-4">
                      <label className="form-label">Type</label>
                      <select
                        className="form-select"
                        value={assessmentForm.assessmentType}
                        onChange={(e) => {
                          const nextType = e.target.value;
                          setAssessmentForm((prev) => ({
                            ...prev,
                            assessmentType: nextType,
                            level: nextType === "programming" ? Number(prev.level) || 1 : 1,
                            addLevels: nextType === "mcq" ? prev.addLevels : false,
                            levelsText: nextType === "mcq" ? prev.levelsText : "",
                            questionIds: []
                          }));
                        }}
                        disabled={Boolean(editingAssessmentId)}
                      >
                        <option value="mcq">MCQ</option>
                        <option value="programming">Programming</option>
                      </select>
                    </div>
                    {assessmentForm.assessmentType === "programming" && (
                      <div className="col-md-4">
                        <label className="form-label">Level</label>
                        <select className="form-select" value={assessmentForm.level} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, level: e.target.value }))} disabled={Boolean(editingAssessmentId)}>
                          {Array.from({ length: 10 }, (_, index) => index + 1).map((level) => <option key={level} value={level}>Level {level}</option>)}
                        </select>
                      </div>
                    )}
                    <div className="col-md-4">
                      <label className="form-label">Pass %</label>
                      <input type="number" min={50} max={100} className="form-control" value={assessmentForm.passPercentage} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, passPercentage: e.target.value }))} />
                    </div>
                  </div>
                  {assessmentForm.assessmentType === "mcq" && (
                    <>
                      <div className="form-check form-switch mb-2">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          checked={assessmentForm.addLevels}
                          onChange={(e) => setAssessmentForm((prev) => ({ ...prev, addLevels: e.target.checked, levelsText: e.target.checked ? prev.levelsText : "" }))}
                        />
                        <label className="form-check-label">Add Levels (optional)</label>
                      </div>
                      {assessmentForm.addLevels && (
                        <div className="mb-3">
                          <label className="form-label">Level Labels (comma-separated)</label>
                          <input
                            className="form-control"
                            value={assessmentForm.levelsText}
                            onChange={(e) => setAssessmentForm((prev) => ({ ...prev, levelsText: e.target.value }))}
                            placeholder="Easy, Medium, Hard"
                          />
                          <div className="small text-muted mt-1">
                            Students will see level tags only when labels are provided.
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  <div className="row g-2 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Number of Questions</label>
                      <input
                        type="number"
                        min={1}
                        max={MAX_QUESTION_COUNT}
                        required
                        className="form-control"
                        value={assessmentForm.questionCount}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const nextCount = Number(raw) || 0;
                          setAssessmentForm((prev) => ({
                            ...prev,
                            questionCount: raw,
                            questionIds: prev.questionIds.slice(0, nextCount)
                          }));
                        }}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Time Limit (minutes)</label>
                      <input type="number" min={1} max={180} className="form-control" value={assessmentForm.timeLimitMinutes} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, timeLimitMinutes: e.target.value }))} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Credits</label>
                      <input type="number" min={0} className="form-control" value={assessmentForm.creditPoints} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, creditPoints: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-check form-switch mb-4">
                    <input className="form-check-input" type="checkbox" role="switch" checked={assessmentForm.isActive} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                    <label className="form-check-label">Assessment visible to students</label>
                  </div>
                  {editingAssessmentId ? (
                    <button type="button" className="btn btn-ll w-100" onClick={saveAssessmentChanges}>Save Assessment Changes</button>
                  ) : (
                    <button type="submit" className="btn btn-ll w-100">Continue to Question Builder</button>
                  )}
                </form>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-7">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Step 2: {editingAssessmentId ? "Manage Questions" : "Add Questions"}</h6>
                {editingAssessmentId ? (
                  <>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div className="small text-muted">
                        Selected: {assessmentForm.questionIds.length} / {Number(assessmentForm.questionCount) || 0}
                      </div>
                      <div className="small text-muted">
                        Available: {filteredAssessmentQuestions.length}
                      </div>
                    </div>
                    <div style={{ maxHeight: 560, overflowY: "auto" }}>
                      {filteredAssessmentQuestions.length === 0 ? (
                        <p className="text-muted mb-0">No matching questions found for this assessment type and level.</p>
                      ) : filteredAssessmentQuestions.map((question) => {
                        const questionId = String(question._id);
                        const checked = assessmentForm.questionIds.includes(questionId);
                        return (
                          <label key={question._id} className="border rounded-3 p-3 mb-2 d-block" style={{ cursor: "pointer" }}>
                            <div className="d-flex align-items-start gap-3">
                              <input
                                type="checkbox"
                                className="form-check-input mt-1"
                                checked={checked}
                                onChange={() => toggleAssessmentQuestion(questionId)}
                              />
                              <div className="flex-grow-1">
                                <div className="d-flex flex-wrap gap-2 mb-1">
                                  <span className="badge bg-secondary text-capitalize">{question.section?.replaceAll("_", " ")}</span>
                                  <span className="badge bg-primary">Level {Number(question.level) || 1}</span>
                                  <span className="badge bg-light text-dark text-uppercase">{question.questionType}</span>
                                </div>
                                <p className="mb-1 fw-semibold">{question.question}</p>
                                {question.options?.length > 0 ? <p className="small text-muted mb-0">Options: {question.options.join(", ")}</p> : null}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                    <div className="small text-muted mt-2">
                      Tip: Increase Number of Questions in Step 1 to add extra questions, decrease it to remove questions, then select exactly that many here and click Save Assessment Changes.
                    </div>
                  </>
                ) : builderStep === 1 ? (
                  <p className="text-muted mb-0">Complete Step 1 and click Continue to Question Builder.</p>
                ) : (
                  <>
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <div className="fw-semibold">Question {currentQuestionIndex + 1} of {draftQuestions.length}</div>
                      <div className="small text-muted">Completed: {draftQuestions.filter(Boolean).length} / {draftQuestions.length}</div>
                    </div>
                    <div className="progress mb-3" style={{ height: 8 }}>
                      <div className="progress-bar" style={{ width: `${Math.round((draftQuestions.filter(Boolean).length / Math.max(draftQuestions.length, 1)) * 100)}%` }} />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">{assessmentForm.assessmentType === "mcq" ? "Question Text" : "Problem Statement"}</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={builderQuestionForm.question}
                        onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, question: e.target.value }))}
                      />
                    </div>

                    {assessmentForm.assessmentType === "mcq" ? (
                      <>
                        <div className="mb-3">
                          <label className="form-label">Options (comma separated)</label>
                          <input className="form-control" value={builderQuestionForm.options} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, options: e.target.value }))} placeholder="Option A, Option B, Option C" />
                        </div>
                        <div className="mb-3">
                          <label className="form-label">Correct Answer</label>
                          <input className="form-control" value={builderQuestionForm.correctAnswer} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, correctAnswer: e.target.value }))} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="row g-2 mb-3">
                          <div className="col-md-4">
                            <label className="form-label">Input Format</label>
                            <textarea className="form-control" rows={2} value={builderQuestionForm.inputFormat} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, inputFormat: e.target.value }))} />
                          </div>
                          <div className="col-md-4">
                            <label className="form-label">Output Format</label>
                            <textarea className="form-control" rows={2} value={builderQuestionForm.outputFormat} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, outputFormat: e.target.value }))} />
                          </div>
                          <div className="col-md-4">
                            <label className="form-label">Constraints</label>
                            <textarea className="form-control" rows={2} value={builderQuestionForm.constraints} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, constraints: e.target.value }))} />
                          </div>
                        </div>
                        <div className="row g-2 mb-3">
                          <div className="col-md-6">
                            <label className="form-label">Sample Input (Visible)</label>
                            <textarea className="form-control" rows={2} value={builderQuestionForm.sampleInput} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, sampleInput: e.target.value }))} />
                          </div>
                          <div className="col-md-6">
                            <label className="form-label">Sample Output (Visible)</label>
                            <textarea className="form-control" rows={2} value={builderQuestionForm.sampleOutput} onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, sampleOutput: e.target.value }))} />
                          </div>
                        </div>

                        <div className="border rounded-3 p-3 mb-3">
                          <h6 className="fw-semibold mb-2">Visible Test Cases</h6>
                          <div className="small text-muted mb-2">Shown to students for guidance.</div>
                          <textarea
                            className="form-control font-monospace"
                            rows={4}
                            placeholder='[{"input":"2 3","output":"5"}]'
                            value={builderQuestionForm.visibleTestCasesText}
                            onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, visibleTestCasesText: e.target.value }))}
                          />
                        </div>

                        <div className="border rounded-3 p-3 mb-3" style={{ borderColor: "#dc3545" }}>
                          <h6 className="fw-semibold mb-2 text-danger">Hidden Test Cases (Not visible to students)</h6>
                          <div className="small text-muted mb-2">Used only in backend evaluation and credit decision.</div>
                          <textarea
                            className="form-control font-monospace"
                            rows={4}
                            placeholder='[{"input":"10 20","output":"30"}]'
                            value={builderQuestionForm.hiddenTestCasesText}
                            onChange={(e) => setBuilderQuestionForm((prev) => ({ ...prev, hiddenTestCasesText: e.target.value }))}
                          />
                        </div>
                      </>
                    )}

                    <div className="d-flex gap-2 flex-wrap">
                      <button type="button" className="btn btn-outline-secondary" onClick={() => goToDraftQuestion(Math.max(0, currentQuestionIndex - 1))} disabled={currentQuestionIndex === 0}>Previous</button>
                      <button type="button" className="btn btn-outline-primary" onClick={() => saveCurrentDraftQuestion(true)}>Save Question {currentQuestionIndex + 1}</button>
                      <button type="button" className="btn btn-outline-secondary" onClick={() => goToDraftQuestion(Math.min(draftQuestions.length - 1, currentQuestionIndex + 1))} disabled={currentQuestionIndex >= draftQuestions.length - 1}>Next</button>
                      <button type="button" className="btn btn-ll ms-auto" onClick={createAssessment}>Create Assessment</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default QuestionManagementPage;