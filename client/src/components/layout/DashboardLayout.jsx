import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS } from "../../utils/roles";

const DashboardLayout = ({ title, navItems = [], children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="d-flex">
      {/* Sidebar */}
      <aside className="ll-sidebar">
        <div className="ll-brand">
          Learn<span>Lift</span>
        </div>
        <nav className="py-2 flex-grow-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => (isActive ? "active" : "")}
            >
              {item.icon && <span className="me-1">{item.icon}</span>}
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ll-sidebar-role-badge">
          {ROLE_LABELS[user?.role] || user?.role || "User"}
        </div>
      </aside>

      {/* Main area */}
      <div className="ll-main-wrap w-100">
        {/* Topbar */}
        <header className="ll-topbar">
          <h6 className="ll-page-title me-auto">{title}</h6>
          <span className="ll-user-info d-none d-md-inline">
            {user?.name || user?.email}
          </span>
          <button className="btn btn-sm btn-outline-danger ms-3" onClick={handleLogout}>
            Sign out
          </button>
        </header>

        {/* Page content */}
        <main className="ll-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;

