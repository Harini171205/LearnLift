const SKILL_ICONS = {
  java: "☕", python: "🐍", javascript: "🟨", "c++": "⚙️",
  aptitude: "🧠", dbms: "🗄️", "operating systems": "💻",
  "computer networks": "🌐", "web development": "🌍",
  "cloud computing": "☁️", default: "📚"
};

const getIcon = (name = "") => SKILL_ICONS[name.toLowerCase()] || SKILL_ICONS.default;

const SkillCard = ({ skill, onStart, isSelected }) => {
  const selected = isSelected ?? skill.userSelected;
  const progress = skill.userProgress || 0;

  return (
    <div className="ll-skill-card">
      <div className="ll-skill-icon">{getIcon(skill.name)}</div>
      <div className="d-flex justify-content-between align-items-start mb-1">
        <h6 className="mb-0 fw-semibold">{skill.name}</h6>
        {selected && (
          <span className="badge" style={{ background: "rgba(15,118,110,.14)", color: "var(--ll-primary)", fontSize: ".7rem" }}>
            Enrolled
          </span>
        )}
      </div>
      <small className="text-muted d-block mb-2">{skill.category}</small>

      {/* Progress */}
      <div className="d-flex justify-content-between mb-1" style={{ fontSize: ".8rem" }}>
        <span>Progress</span>
        <span className="fw-semibold">{progress}%</span>
      </div>
      <div className="progress mb-3" style={{ height: 6 }}>
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>

      {/* Levels */}
      <div className="d-flex gap-1 mb-3">
        {Array.from({ length: 10 }, (_, index) => index + 1).map((lvl) => (
          <span
            key={lvl}
            className="badge rounded-pill"
            style={{
              fontSize: ".7rem",
              background: (skill.completedLevels || []).includes(lvl)
                ? "var(--ll-primary)"
                : "#e9ecef",
              color: (skill.completedLevels || []).includes(lvl) ? "#fff" : "#6b7280"
            }}
          >
            L{lvl}
          </span>
        ))}
      </div>

      <button
        className="btn btn-ll w-100 btn-sm"
        onClick={() => onStart && onStart(skill)}
      >
        Start Assessment
      </button>
    </div>
  );
};

export default SkillCard;
