import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useApiData } from "../hooks/useApiData";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard",      path: "/student/dashboard" },
  { label: "Leaderboard",    path: "/leaderboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments",    path: "/student/assessments" },
  { label: "Submissions",    path: "/student/submissions" },
  { label: "History",        path: "/student/history" }
];

const SkillLearningPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedSkillIds, setSelectedSkillIds] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [assessmentCountBySkill, setAssessmentCountBySkill] = useState({});
  const [loadingAssessmentCounts, setLoadingAssessmentCounts] = useState(false);

  const { data: skills, loading, error } = useApiData(
    () => studentService.getSkills(),
    [user?.email]
  );

  const allSkills = Array.isArray(skills) ? skills : [];
  const categories = ["All", ...new Set(allSkills.map((skill) => skill.category).filter(Boolean))];

  const filtered =
    activeCategory === "All"
      ? allSkills
      : allSkills.filter((s) => s.category === activeCategory);

  const skillIdsKey = useMemo(
    () => allSkills.map((skill) => skill._id).filter(Boolean).sort().join("|"),
    [allSkills]
  );

  useEffect(() => {
    if (!allSkills.length) {
      setAssessmentCountBySkill({});
      return;
    }

    let cancelled = false;

    const fetchAssessmentCounts = async () => {
      try {
        setLoadingAssessmentCounts(true);
        const entries = await Promise.all(
          allSkills.map(async (skill) => {
            try {
              const res = await studentService.getAssessments(skill._id);
              const list = Array.isArray(res?.data) ? res.data : [];
              return [skill._id, list.length];
            } catch {
              return [skill._id, 0];
            }
          })
        );

        if (!cancelled) {
          setAssessmentCountBySkill(Object.fromEntries(entries));
        }
      } finally {
        if (!cancelled) {
          setLoadingAssessmentCounts(false);
        }
      }
    };

    fetchAssessmentCounts();

    return () => {
      cancelled = true;
    };
  }, [skillIdsKey]);

  const toggleSkill = (skillId) =>
    setSelectedSkillIds((prev) =>
      prev.includes(skillId) ? prev.filter((id) => id !== skillId) : [...prev, skillId]
    );

  const saveSelection = async () => {
    if (selectedSkillIds.length === 0) return;
    try {
      setSaving(true);
      await studentService.selectSkills({
        skillIds: selectedSkillIds,
        careerInterests: []
      });
      setMessage(`${selectedSkillIds.length} skill(s) selected successfully!`);
    } catch (err) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const openSkillContent = (skillId) => {
    navigate(`/student/skills/${skillId}`);
  };

  return (
    <DashboardLayout title="Skill Learning" navItems={navItems}>
      {/* Toolbar */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`btn btn-sm ${activeCategory === cat ? "btn-ll" : "btn-outline-secondary"}`}
            onClick={() => setActiveCategory(cat)}
          >
            {cat}
          </button>
        ))}
        <div className="ms-auto d-flex align-items-center gap-2">
          {selectedSkillIds.length > 0 && (
            <span className="badge" style={{ background: "var(--ll-primary)", color: "#fff", padding: ".4rem .8rem" }}>
              {selectedSkillIds.length} selected
            </span>
          )}
          <button className="btn btn-ll btn-sm" onClick={saveSelection} disabled={saving || selectedSkillIds.length === 0}>
            {saving ? <span className="spinner-border spinner-border-sm me-1" /> : null}
            Save Selection
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {message && <div className="alert alert-success alert-dismissible">{message}</div>}
      {loading && <div className="progress mb-3" style={{ height: 3 }}><div className="progress-bar progress-bar-animated w-100" /></div>}

      {/* Skill grid */}
      <div className="row g-3">
        {filtered.length === 0 && !loading ? (
          <div className="col-12">
            <div className="card-section text-center text-muted py-5">
              No skills found. Ask your faculty to add skills.
            </div>
          </div>
        ) : (
          filtered.map((skill) => (
            <div key={skill._id} className="col-sm-6 col-lg-4">
              {(() => {
                const assessmentCount = Number(assessmentCountBySkill[skill._id] || 0);
                const hasAssessments = assessmentCount > 0;

                return (
              <div
                className="ll-skill-card"
                style={selectedSkillIds.includes(skill._id) ? { borderTop: "3px solid var(--ll-primary)" } : {}}
              >
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <div style={{ fontSize: "1.6rem", marginBottom: ".2rem" }}>📘</div>
                    <h6 className="fw-semibold mb-0">{skill.name}</h6>
                    <small className="text-muted">{skill.category}</small>
                    {skill.createdBy?.name && (
                      <small className="d-block text-muted">Added by: {skill.createdBy.name}</small>
                    )}
                    <small className="d-block mt-1" style={{ color: hasAssessments ? "var(--ll-success)" : "#6b7280", fontWeight: 600 }}>
                      {loadingAssessmentCounts ? "Checking assessments..." : `${assessmentCount} assessment${assessmentCount === 1 ? "" : "s"} available`}
                    </small>
                  </div>
                  <button
                    className={`btn btn-sm ${selectedSkillIds.includes(skill._id) ? "btn-ll" : "btn-outline-secondary"}`}
                    onClick={() => toggleSkill(skill._id)}
                  >
                    {selectedSkillIds.includes(skill._id) ? "✓ Selected" : "+ Select"}
                  </button>
                </div>

                {/* Resources */}
                {(skill.resources || []).length > 0 && (
                  <div className="mb-3">
                    <small className="text-muted d-block mb-1 fw-semibold">Resources</small>
                    {skill.resources.map((r, i) => (
                      <a
                        key={i}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="d-block text-decoration-none mb-1"
                        style={{ fontSize: ".82rem", color: "var(--ll-primary)" }}
                      >
                        🔗 {r.title || r.type}
                      </a>
                    ))}
                  </div>
                )}

                {/* Levels */}
                <div className="d-flex gap-1 mb-3">
                  {Array.from({ length: 10 }, (_, index) => index + 1).map((lvl) => (
                    <span
                      key={lvl}
                      className="badge rounded-pill"
                      style={{ fontSize: ".72rem", background: "#e9ecef", color: "#6b7280" }}
                    >
                      L{lvl}
                    </span>
                  ))}
                </div>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-ll btn-sm flex-grow-1" onClick={() => openSkillContent(skill._id)}>
                    Start Learning
                  </button>
                </div>
              </div>
                );
              })()}
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
};

export default SkillLearningPage;
