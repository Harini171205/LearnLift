import { useState } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import { useApiData } from "../hooks/useApiData";
import { studentService } from "../services/studentService";

const navItems = [
  { label: "Dashboard",      path: "/student/dashboard" },
  { label: "Skill Learning", path: "/student/skills" },
  { label: "Assessments",    path: "/student/assessments" },
  { label: "Submissions",    path: "/student/submissions" },
  { label: "History",        path: "/student/history" }
];

const SkillLearningPage = () => {
  const { user } = useAuth();
  const [selectedSkillIds, setSelectedSkillIds] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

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

                <a href="/student/assessments" className="btn btn-ll btn-sm w-100">
                  Start Assessment
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
};

export default SkillLearningPage;
