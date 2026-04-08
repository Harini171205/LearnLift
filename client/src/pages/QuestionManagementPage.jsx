import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { facultyService } from "../services/facultyService";

const navItems = [
  { label: "Dashboard", path: "/faculty/dashboard" },
  { label: "Question Bank", path: "/faculty/questions" }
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

// Maps question sections to skill categories used for filtering skill dropdown.
const SECTION_CATEGORY_MAP = {
  programming: ["programming", "programming languages"],
  core_subject: ["core subjects", "core", "coresubjects"],
  aptitude: ["aptitude"],
  web: ["development skills", "developmental skill", "web"],
  cloud: ["development skills", "developmental skill", "cloud"]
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

const getCategoryFromSection = (section) => {
  if (section === "core_subject") return "core subjects";
  return section;
};

const defaultQuestion = {
  question: "",
  section: "programming",
  topic: "",
  language: "generic",
  skillId: "",
  level: 1,
  options: "",
  correctAnswer: "",
  questionType: "mcq"
};

const defaultSkill = { name: "", category: "programming" };

const FIXED_QUESTION_COUNT = 20;

const defaultAssessment = {
  skill: "",
  title: "",
  level: 1,
  assessmentType: "mcq",
  passPercentage: 80,
  questionCount: FIXED_QUESTION_COUNT,
  timeLimitMinutes: 30,
  isActive: true,
  questionIds: []
};

const QuestionManagementPage = () => {
  const [activeTab, setActiveTab] = useState("questions");
  const [questionForm, setQuestionForm] = useState(defaultQuestion);
  const [editingQuestionId, setEditingQuestionId] = useState("");
  const [questions, setQuestions] = useState([]);
  const [skills, setSkills] = useState([]);
  const [skillCategoryFilter, setSkillCategoryFilter] = useState("All");
  const [skillForm, setSkillForm] = useState(defaultSkill);
  const [assessmentForm, setAssessmentForm] = useState(defaultAssessment);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [filterTopic, setFilterTopic] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterLevel, setFilterLevel] = useState("");
  const [filterSearch, setFilterSearch] = useState("");

  const selectableSkills = useMemo(() => {
    const allowed = (SECTION_CATEGORY_MAP[questionForm.section] || []).map(normalizeCategory);
    return skills
      .filter((skill) => allowed.includes(normalizeCategory(skill.category)))
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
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
      (item) =>
        item.questionType === assessmentForm.assessmentType
        && Number(item.level || assessmentForm.level) === Number(assessmentForm.level)
    ),
    [questions, assessmentForm.assessmentType, assessmentForm.level]
  );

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
      const [qRes, sRes] = await Promise.all([
        facultyService.getQuestions(),
        facultyService.getSkills()
      ]);
      setQuestions(qRes.data || []);
      setSkills(sRes.data || []);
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
      const selectedSkillStillValid = selectableSkills.some((item) => item._id === prev.skillId);
      if (selectedSkillStillValid) return prev;
      return {
        ...prev,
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

  const saveQuestion = async (e) => {
    e.preventDefault();
    const selectedSkill = skills.find((item) => item._id === questionForm.skillId);
    if (!selectedSkill) {
      showMsg("Please select a skill before adding the question.", true);
      return;
    }

    const resolvedSection = questionForm.section;
    const payload = {
      ...questionForm,
      section: resolvedSection,
      topic: selectedSkill.name,
      language: "generic",
      category: getCategoryFromSection(resolvedSection),
      level: Number(questionForm.level) || 1,
      options: questionForm.questionType === "mcq"
        ? questionForm.options.split(",").map((item) => item.trim()).filter(Boolean)
        : []
    };

    try {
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
      topic: question.topic,
      language: question.language || "generic",
      skillId: matchedSkill?._id || "",
      level: Number(question.level) || 1,
      options: (question.options || []).join(", "),
      correctAnswer: question.correctAnswer,
      questionType: question.questionType
    });
    setActiveTab("questions");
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

  const addSkill = async (e) => {
    e.preventDefault();
    try {
      await facultyService.createSkill({ ...skillForm, resources: [] });
      showMsg("Skill created successfully.");
      setSkillForm(defaultSkill);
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

  const toggleAssessmentQuestion = (questionId) => {
    setAssessmentForm((prev) => ({
      ...prev,
      questionIds: prev.questionIds.includes(questionId)
        ? prev.questionIds.filter((item) => item !== questionId)
        : [...prev.questionIds, questionId].slice(0, FIXED_QUESTION_COUNT)
    }));
  };

  const autoPickAssessmentQuestions = () => {
    const pool = [...filteredAssessmentQuestions];
    if (pool.length === 0) {
      showMsg("No matching questions available for this level and type.", true);
      return;
    }

    // Randomize the current filtered pool and pick the configured question count.
    for (let index = pool.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [pool[index], pool[randomIndex]] = [pool[randomIndex], pool[index]];
    }

    const limit = FIXED_QUESTION_COUNT;
    const pickedIds = pool.slice(0, limit).map((item) => item._id);

    setAssessmentForm((prev) => ({
      ...prev,
      questionIds: pickedIds
    }));

    showMsg(`Auto-picked ${pickedIds.length} question(s) for Level ${assessmentForm.level}.`);
  };

  const createAssessment = async (e) => {
    e.preventDefault();
    try {
      await facultyService.createAssessment({
        skill: assessmentForm.skill,
        title: assessmentForm.title,
        level: Number(assessmentForm.level),
        assessmentType: assessmentForm.assessmentType,
        passPercentage: Number(assessmentForm.passPercentage),
        questionCount: FIXED_QUESTION_COUNT,
        timeLimitMinutes: Number(assessmentForm.timeLimitMinutes),
        isActive: assessmentForm.isActive,
        questions: assessmentForm.questionIds.slice(0, FIXED_QUESTION_COUNT)
      });
      showMsg("Assessment saved successfully.");
      setAssessmentForm(defaultAssessment);
    } catch (err) {
      showMsg(err.message, true);
    }
  };

  return (
    <DashboardLayout title="Question Management" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}
      {message && <div className="alert alert-success mb-3">{message}</div>}

      <ul className="nav nav-tabs mb-4">
        {["questions", "skills", "assessments"].map((key) => (
          <li key={key} className="nav-item">
            <button className={`nav-link${activeTab === key ? " active" : ""}`} onClick={() => setActiveTab(key)}>
              {key === "questions" ? "ðŸ“ Questions" : key === "skills" ? "ðŸ›  Skills" : "ðŸ“‹ Assessments"}
            </button>
          </li>
        ))}
      </ul>

      {activeTab === "questions" && (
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
                      {Object.keys(SECTION_CATEGORY_MAP).map((sectionKey) => (
                        <option key={sectionKey} value={sectionKey}>{sectionKey.replaceAll("_", " ")}</option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Skill</label>
                    <select
                      className="form-select"
                      value={questionForm.skillId}
                      onChange={(e) => {
                        const selectedSkill = skills.find((item) => item._id === e.target.value);
                        setQuestionForm((prev) => ({
                          ...prev,
                          skillId: e.target.value,
                          topic: selectedSkill?.name || "",
                          language: "generic"
                        }));
                      }}
                      required
                    >
                      <option value="">Select skill</option>
                      {selectableSkills.map((skill) => (
                        <option key={skill._id} value={skill._id}>{skill.name} ({formatCategory(skill.category)})</option>
                      ))}
                    </select>
                    {selectableSkills.length === 0 && (
                      <small className="text-muted d-block mt-1">No skills available under this section.</small>
                    )}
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
                  <div className="mb-4">
                    <label className="form-label">Correct Answer</label>
                    <input className="form-control" value={questionForm.correctAnswer} onChange={(e) => setQuestionForm((prev) => ({ ...prev, correctAnswer: e.target.value }))} required />
                  </div>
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
                      {Object.keys(SECTION_CATEGORY_MAP).map((s) => (
                        <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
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
                <h6 className="fw-bold mb-3">Add Skill</h6>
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
                  <button type="submit" className="btn btn-ll w-100">Create Skill</button>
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
                          </div>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => deleteSkill(skill._id)}>Delete</button>
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                          {Array.from({ length: 10 }, (_, i) => i + 1).map((lv) => {
                            const cnt = (levelCountBySkill[skill.name] || {})[lv] || 0;
                            return (
                              <span
                                key={lv}
                                className={`badge ${cnt >= FIXED_QUESTION_COUNT ? "bg-success" : cnt > 0 ? "bg-warning text-dark" : "bg-light text-secondary border"}`}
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

      {activeTab === "assessments" && (
        <div className="row g-4">
          <div className="col-12 col-xl-5">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <h6 className="fw-bold mb-3">Create / Update Assessment</h6>
                <form onSubmit={createAssessment}>
                  <div className="mb-3">
                    <label className="form-label">Skill</label>
                    <select className="form-select" value={assessmentForm.skill} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, skill: e.target.value }))} required>
                      <option value="">Select a skill</option>
                      {skills.map((skill) => <option key={skill._id} value={skill._id}>{skill.name}</option>)}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Assessment Title</label>
                    <input className="form-control" value={assessmentForm.title} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, title: e.target.value }))} required />
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-md-4">
                      <label className="form-label">Level</label>
                      <select className="form-select" value={assessmentForm.level} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, level: e.target.value }))}>
                        {Array.from({ length: 10 }, (_, index) => index + 1).map((level) => <option key={level} value={level}>Level {level}</option>)}
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Type</label>
                      <select className="form-select" value={assessmentForm.assessmentType} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, assessmentType: e.target.value, questionIds: [] }))}>
                        <option value="mcq">MCQ</option>
                        <option value="programming">Programming</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Pass %</label>
                      <input type="number" min={50} max={100} className="form-control" value={assessmentForm.passPercentage} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, passPercentage: e.target.value }))} />
                    </div>
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-md-6">
                      <label className="form-label">Question Count</label>
                      <input type="number" className="form-control" value={FIXED_QUESTION_COUNT} disabled readOnly />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Time Limit (minutes)</label>
                      <input type="number" min={1} max={180} className="form-control" value={assessmentForm.timeLimitMinutes} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, timeLimitMinutes: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-check form-switch mb-4">
                    <input className="form-check-input" type="checkbox" role="switch" checked={assessmentForm.isActive} onChange={(e) => setAssessmentForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                    <label className="form-check-label">Assessment visible to students</label>
                  </div>
                  <button type="submit" className="btn btn-ll w-100">Save Assessment</button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-12 col-xl-7">
            <div className="card ll-chart-card h-100">
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Question Pool</h6>
                  <div className="d-flex align-items-center gap-2">
                    <span className="small text-muted">Select {FIXED_QUESTION_COUNT} questions (fixed)</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={autoPickAssessmentQuestions}
                      disabled={filteredAssessmentQuestions.length === 0}
                    >
                      Auto-pick for this level
                    </button>
                  </div>
                </div>
                <div className={`small mb-2 rounded-2 px-3 py-2 ${filteredAssessmentQuestions.length >= FIXED_QUESTION_COUNT ? "bg-success bg-opacity-10 text-success" : filteredAssessmentQuestions.length > 0 ? "bg-warning bg-opacity-10 text-warning-emphasis" : "bg-danger bg-opacity-10 text-danger"}`}>
                  Level {assessmentForm.level} Â· {assessmentForm.assessmentType.toUpperCase()} â€” <strong>{filteredAssessmentQuestions.length}</strong> question{filteredAssessmentQuestions.length !== 1 ? "s" : ""} available
                  {filteredAssessmentQuestions.length === 0 && <span className="ms-1">â€” add questions to this level first</span>}
                  {filteredAssessmentQuestions.length > 0 && filteredAssessmentQuestions.length < FIXED_QUESTION_COUNT && (
                    <span className="ms-1">(need {FIXED_QUESTION_COUNT - filteredAssessmentQuestions.length} more for full shuffle)</span>
                  )}
                  {filteredAssessmentQuestions.length >= FIXED_QUESTION_COUNT && <span className="ms-1">ready for shuffle</span>}
                </div>
                <div style={{ maxHeight: 640, overflowY: "auto" }}>
                  {filteredAssessmentQuestions.length === 0 ? (
                    <p className="text-muted">No {assessmentForm.assessmentType} questions are available yet.</p>
                  ) : filteredAssessmentQuestions.map((question) => (
                    <label key={question._id} className="border rounded-3 p-3 mb-2 d-block" style={{ cursor: "pointer", background: assessmentForm.questionIds.includes(question._id) ? "rgba(15,118,110,.08)" : "#fff" }}>
                      <div className="d-flex align-items-start gap-2">
                        <input type="checkbox" className="form-check-input mt-1" checked={assessmentForm.questionIds.includes(question._id)} onChange={() => toggleAssessmentQuestion(question._id)} />
                        <div>
                          <div className="d-flex flex-wrap gap-2 mb-1">
                            <span className="badge bg-secondary text-capitalize">{question.section?.replaceAll("_", " ")}</span>
                            <span className="badge bg-light text-dark text-capitalize">{question.topic}</span>
                            <span className="badge bg-info text-dark text-capitalize">{question.language?.replaceAll("_", " ")}</span>
                            <span className="badge bg-primary">Level {Number(question.level) || 1}</span>
                          </div>
                          <p className="fw-semibold mb-1">{question.question}</p>
                          <p className="small text-muted mb-0">ID: {question._id}</p>
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default QuestionManagementPage;