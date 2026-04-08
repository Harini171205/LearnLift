const LeaderboardTable = ({ rows = [], columns = [] }) => (
  <div className="ll-table-card">
    <table className="table table-hover mb-0">
      <thead style={{ background: "#f8f9fc" }}>
        <tr>
          <th className="ps-3" style={{ width: 50 }}>#</th>
          {columns.map((col) => (
            <th key={col.key}>{col.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length + 1} className="text-center text-muted py-4">
              No data available
            </td>
          </tr>
        ) : (
          rows.map((row, idx) => (
            <tr key={row._id || idx}>
              <td className="ps-3 fw-bold" style={{ color: idx < 3 ? "var(--ll-primary)" : "#6b7280" }}>
                {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}
              </td>
              {columns.map((col) => (
                <td key={col.key}>{col.render ? col.render(row) : row[col.key] ?? "—"}</td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default LeaderboardTable;
