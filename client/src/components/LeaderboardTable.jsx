const getTopStyle = (rank) => {
  if (rank === 1) {
    return { backgroundColor: "rgba(255, 215, 0, 0.15)" };
  }
  if (rank === 2) {
    return { backgroundColor: "rgba(192, 192, 192, 0.2)" };
  }
  if (rank === 3) {
    return { backgroundColor: "rgba(205, 127, 50, 0.15)" };
  }
  return undefined;
};

const LeaderboardTable = ({ rows = [] }) => (
  <div className="ll-table-card table-responsive">
    <table className="table table-hover mb-0 align-middle">
      <thead style={{ background: "#f8f9fc" }}>
        <tr>
          <th className="ps-3" style={{ width: 80 }}>Rank</th>
          <th>Student Name</th>
          <th>Department</th>
          <th className="text-end">Total Credit Points</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={4} className="text-center text-muted py-4">
              No data available
            </td>
          </tr>
        ) : (
          rows.map((row, idx) => {
            const rank = Number(row.rank || idx + 1);
            return (
              <tr key={row.id || row._id || idx} style={getTopStyle(rank)}>
                <td className="ps-3 fw-bold">{rank}</td>
                <td>
                  <div className="fw-semibold">{row.name || "-"}</div>
                  {row.registerNumber ? <div className="small text-muted">{row.registerNumber}</div> : null}
                </td>
                <td>{row.department || "N/A"}</td>
                <td className="text-end fw-semibold">{Number(row.totalCredits || 0)}</td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  </div>
);

export default LeaderboardTable;
