import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABELS, ROLES } from "../utils/roles";

const getRoleHomePath = (role) => {
  if (role === ROLES.STUDENT) return "/student/dashboard";
  if (role === ROLES.FACULTY) return "/faculty/dashboard";
  return "/credits/dashboard";
};

const ROLE_ICONS = {
  [ROLES.STUDENT]: "🎓",
  [ROLES.FACULTY]: "👩‍🏫",
  [ROLES.CREDITS_TEAM]: "✅"
};

const LoginPage = () => {
  const { role } = useParams();
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    try {
      setError("");
      setLoading(true);
      await loginWithGoogle(role);
      navigate(getRoleHomePath(role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ll-login-page">
      <div className="ll-login-card">
        {/* Back link */}
        <Link to="/" className="text-decoration-none d-block mb-3" style={{ color: "#6b7280", fontSize: ".85rem" }}>
          ← Back to Home
        </Link>

        {/* Logo */}
        <div className="text-center mb-3">
          <span style={{ fontSize: "2.6rem" }}>{ROLE_ICONS[role] || "🔐"}</span>
          <h4 className="fw-bold mt-2 mb-0">{ROLE_LABELS[role] || "User"} Login</h4>
          <p className="text-muted mt-1" style={{ fontSize: ".88rem" }}>
            Sign in with your Google account to continue
          </p>
        </div>

        {/* Email hint */}
        <div className="alert alert-light border mb-3 py-2" style={{ fontSize: ".82rem" }}>
          {role === ROLES.STUDENT && (
            <span>Students: use your <strong>@bitsathy.ac.in</strong> email</span>
          )}
          {role === ROLES.FACULTY && (
            <span>Faculty: use your authorised Google account</span>
          )}
          {role === ROLES.CREDITS_TEAM && (
            <span>Credits Team: use your authorised Google account</span>
          )}
        </div>

        {error && (
          <div className="alert alert-danger py-2" style={{ fontSize: ".88rem" }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-ll w-100 d-flex align-items-center justify-content-center gap-2"
          onClick={onLogin}
          disabled={loading}
          style={{ padding: ".7rem" }}
        >
          {loading ? (
            <span className="spinner-border spinner-border-sm" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M5.26 9.77A7.18 7.18 0 0 1 12 4.89c1.73 0 3.28.63 4.5 1.66l3.35-3.35A11.96 11.96 0 0 0 12 1C7.17 1 3.01 3.87 1.13 7.99l4.13 1.78Z"/>
              <path fill="#34A853" d="M16.4 19.22A7.18 7.18 0 0 1 12 20.11c-2.95 0-5.48-1.78-6.74-4.38L1.13 17.5A11.98 11.98 0 0 0 12 23c2.96 0 5.64-1.0 7.64-2.63l-3.24-1.15Z"/>
              <path fill="#4A90D9" d="M19.64 20.37C21.68 18.34 23 15.33 23 12c0-.74-.07-1.46-.2-2.16H12v4.59h6.19c-.3 1.48-1.09 2.73-2.19 3.58l3.64 2.36Z"/>
              <path fill="#FBBC05" d="M5.26 14.23A7.18 7.18 0 0 1 4.82 12c0-.77.13-1.52.34-2.23L1.03 7.99A11.96 11.96 0 0 0 0 12c0 1.86.43 3.62 1.13 5.2l4.13-2.97Z"/>
            </svg>
          )}
          {loading ? "Signing in…" : "Continue with Google"}
        </button>
      </div>
    </div>
  );
};

export default LoginPage;
