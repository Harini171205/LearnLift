import { useApiData } from "../hooks/useApiData";
import DashboardLayout from "../components/layout/DashboardLayout";
import LeaderboardTable from "../components/LeaderboardTable";
import { creditsService } from "../services/creditsService";

const navItems = [
  { label: "Credits Dashboard", path: "/credits/dashboard" },
  { label: "Leaderboard",       path: "/leaderboard" }
];

const Leaderboard = () => {
  const { data, loading, error } = useApiData(() => creditsService.getAnalytics(), []);

  // data is an array of Credit records: { student: { _id, name, email }, sourceType, points }
  const credits = Array.isArray(data) ? data : [];

  // Aggregate per student
  const studentMap = {};
  credits.forEach((c) => {
    const id = c.student?._id;
    if (!id) return;
    if (!studentMap[id]) {
      studentMap[id] = {
        _id: id,
        name: c.student.name || "—",
        email: c.student.email || "—",
        totalCredits: 0,
        assessments: 0,
        certifications: 0,
        internships: 0,
        projects: 0
      };
    }
    studentMap[id].totalCredits += Number(c.points) || 0;
    const type = c.sourceType;
    if (type && studentMap[id][type + "s"] !== undefined) {
      studentMap[id][type + "s"] += 1;
    }
  });

  const students = Object.values(studentMap);
  const byCredits = [...students].sort((a, b) => b.totalCredits - a.totalCredits);
  const byAssessments = [...students].sort((a, b) => b.assessments - a.assessments);
  const byCerts = [...students].sort((a, b) => b.certifications - a.certifications);
  const byProjects = [...students].sort((a, b) => (b.internships + b.projects) - (a.internships + a.projects));

  const BOARDS = [
    {
      id: "credits",
      title: "🏆 Top Credit Earners",
      data: byCredits.slice(0, 10),
      columns: [
        { key: "name", label: "Student" },
        { key: "email", label: "Email" },
        { key: "totalCredits", label: "Credits" }
      ]
    },
    {
      id: "assessments",
      title: "⚡ Most Active (Assessments)",
      data: byAssessments.slice(0, 10),
      columns: [
        { key: "name", label: "Student" },
        { key: "assessments", label: "Assessment Credits" },
        { key: "totalCredits", label: "Total Credits" }
      ]
    },
    {
      id: "certs",
      title: "📜 Top Certification Achievers",
      data: byCerts.slice(0, 10),
      columns: [
        { key: "name", label: "Student" },
        { key: "certifications", label: "Certifications" },
        { key: "totalCredits", label: "Total Credits" }
      ]
    },
    {
      id: "projects",
      title: "🛠️ Internship & Project Stars",
      data: byProjects.slice(0, 10),
      columns: [
        { key: "name", label: "Student" },
        { key: "internships", label: "Internships" },
        { key: "projects", label: "Projects" },
        { key: "totalCredits", label: "Total Credits" }
      ]
    }
  ];

  return (
    <DashboardLayout title="Leaderboard" navItems={navItems}>
      {error && <div className="alert alert-danger mb-3">{error}</div>}

      {loading && (
        <div className="progress mb-3" style={{ height: "4px" }}>
          <div className="progress-bar progress-bar-striped progress-bar-animated w-100" />
        </div>
      )}

      {students.length === 0 && !loading ? (
        <div className="text-center py-5">
          <p className="text-muted fs-5">No leaderboard data available yet.</p>
          <p className="text-muted small">Data will appear once students earn credits.</p>
        </div>
      ) : (
        <div className="row g-4">
          {BOARDS.map((board) => (
            <div key={board.id} className="col-12 col-xl-6">
              <div className="card ll-chart-card h-100">
                <div className="card-body">
                  <h6 className="card-title fw-bold mb-3">{board.title}</h6>
                  <LeaderboardTable rows={board.data} columns={board.columns} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export default Leaderboard;
