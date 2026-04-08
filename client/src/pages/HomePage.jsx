import { Link } from "react-router-dom";
import { ROLES } from "../utils/roles";

const ROLES_CONFIG = [
  { role: ROLES.STUDENT,      icon: "🎓", label: "Student",      desc: "Learn skills, take assessments, track credits" },
  { role: ROLES.FACULTY,      icon: "👩‍🏫", label: "Faculty",      desc: "Manage questions, assessments & skills" },
  { role: ROLES.CREDITS_TEAM, icon: "✅", label: "Credits Team", desc: "Review and approve student submissions" }
];

const HomePage = () => (
  <div className="ll-hero">
    <div className="container py-5">
      {/* Hero text */}
      <div className="row justify-content-center text-center mb-5">
        <div className="col-lg-8">
          <div style={{ fontSize: "3rem", marginBottom: ".5rem" }}>🚀</div>
          <h1 className="display-4 fw-bold mb-3">Welcome to LearnLift</h1>
          <p className="lead" style={{ color: "rgba(255,255,255,.7)", maxWidth: 520, margin: "0 auto" }}>
            Student Development &amp; Placement Preparation Platform for&nbsp;
            <strong>Bannari Amman Institute of Technology</strong>
          </p>
          <div className="d-flex justify-content-center gap-3 mt-3 flex-wrap">
            <span className="badge" style={{ background: "rgba(79,110,247,.3)", color: "#a8c8ff", padding: ".45rem .9rem", borderRadius: 20 }}>Skill Learning</span>
            <span className="badge" style={{ background: "rgba(79,110,247,.3)", color: "#a8c8ff", padding: ".45rem .9rem", borderRadius: 20 }}>Assessments</span>
            <span className="badge" style={{ background: "rgba(79,110,247,.3)", color: "#a8c8ff", padding: ".45rem .9rem", borderRadius: 20 }}>Credits Tracking</span>
            <span className="badge" style={{ background: "rgba(79,110,247,.3)", color: "#a8c8ff", padding: ".45rem .9rem", borderRadius: 20 }}>Leaderboard</span>
          </div>
        </div>
      </div>

      {/* Role cards */}
      <div className="row justify-content-center g-4">
        {ROLES_CONFIG.map(({ role, icon, label, desc }) => (
          <div key={role} className="col-sm-6 col-md-4">
            <Link to={`/login/${role}`} className="ll-role-card">
              <div style={{ fontSize: "2.4rem", marginBottom: ".6rem" }}>{icon}</div>
              <h5 className="fw-bold mb-1">{label}</h5>
              <p style={{ color: "rgba(255,255,255,.65)", fontSize: ".88rem", margin: 0 }}>{desc}</p>
              <div className="mt-3">
                <span className="btn btn-sm btn-ll">Sign In →</span>
              </div>
            </Link>
          </div>
        ))}
      </div>

      <p className="text-center mt-5" style={{ color: "rgba(255,255,255,.35)", fontSize: ".8rem" }}>
        Bannari Amman Institute of Technology — BIT Sathy
      </p>
    </div>
  </div>
);

export default HomePage;
