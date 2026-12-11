
import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';
import StatCard from '../../../components/StatCard';
import RecentActivities from '../../../components/RecentActivities';

const statistics = [
  {
    title: 'Total Students',
    value: '2,450',
    description: 'Registered student records',
    icon: '♙',
  },
  {
    title: 'Total Lecturers',
    value: '86',
    description: 'Academic staff records',
    icon: '♟',
  },
  {
    title: 'Departments',
    value: '12',
    description: 'Academic departments',
    icon: '▤',
  },
  {
    title: 'Courses',
    value: '64',
    description: 'Available academic courses',
    icon: '▧',
  },
];

export default function DashboardPage() {
  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <h1>Welcome back, Administrator</h1>
              <p>Here is an overview of your university activities.</p>
            </div>

            <span className="academic-badge">2026 / 2027 Academic Year</span>
          </section>

          <section className="statistics-grid">
            {statistics.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </section>

          <section className="dashboard-bottom">
            <RecentActivities />

            <section className="dashboard-panel quick-actions">
              <div className="panel-heading">
                <h3>Quick Actions</h3>
                <span>Common administrative tasks</span>
              </div>

              <button>Register a Student</button>
              <button>Add a Lecturer</button>
              <button>Create a Course</button>
              <button>Generate Results</button>
            </section>
          </section>
        </div>
      </main>
    </div>
  );
}
