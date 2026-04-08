const StatCard = ({ title, value, subtitle, accentColor }) => (
  <div className="ll-stat-card" style={accentColor ? { borderLeftColor: accentColor } : {}}>
    <div className="ll-stat-label">{title}</div>
    <div className="ll-stat-value mt-1">{value}</div>
    {subtitle && <div className="ll-stat-label mt-1" style={{ fontSize: ".78rem" }}>{subtitle}</div>}
  </div>
);

export default StatCard;

