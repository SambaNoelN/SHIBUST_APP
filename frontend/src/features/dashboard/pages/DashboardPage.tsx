import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import RecentActivities, {
  type DashboardActivity,
} from "../../../components/RecentActivities";
import Sidebar from "../../../components/layout/Sidebar";
import Topbar from "../../../components/layout/Topbar";
import StatCard from "../../../components/StatCard";
import api from "../../../services/api";
import { useAuth } from "../../auth/AuthContext";

interface AdminDashboard {
  generatedAt: string;
  statistics: {
    totalStudents: number;
    activeStudents: number;
    invitedStudents: number;
    totalLecturers: number;
    totalDepartments: number;
    totalCourses: number;
    totalExaminations: number;
    pendingExaminations: number;
    publishedResults: number;
  };
  recentActivities: DashboardActivity[];
}

interface StudentDashboard {
  student: {
    firstName: string;
    lastName: string;
    matricule: string;
    isCurrentlyEnrolled: boolean;
  };
  cgpa: {
    gpa: number;
    totalCredits: number;
    courseCount: number;
  };
  publishedResultCount: number;
  notifications: DashboardNotification[];
}

interface DashboardNotification {
  id: string;
  title: string;
  message: string;
  link: string;
  readAt: string | null;
  createdAt: string;
}

const adminCards = (statistics: AdminDashboard["statistics"]) => [
  {
    title: "Total Students",
    value: statistics.totalStudents,
    description: `${statistics.activeStudents} currently enrolled`,
    icon: "♙",
  },
  {
    title: "Invited Students",
    value: statistics.invitedStudents,
    description: "Awaiting account activation",
    icon: "✉",
  },
  {
    title: "Lecturer Accounts",
    value: statistics.totalLecturers,
    description: "Registered lecturer accounts",
    icon: "♟",
  },
  {
    title: "Departments",
    value: statistics.totalDepartments,
    description: "Represented by student records",
    icon: "▤",
  },
  {
    title: "Courses with Activity",
    value: statistics.totalCourses,
    description: "Referenced in examinations or results",
    icon: "▧",
  },
  {
    title: "Examinations",
    value: statistics.totalExaminations,
    description: `${statistics.pendingExaminations} awaiting approval`,
    icon: "◫",
  },
  {
    title: "Published Results",
    value: statistics.publishedResults,
    description: "Visible to students",
    icon: "▥",
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [adminDashboard, setAdminDashboard] = useState<AdminDashboard | null>(
    null,
  );
  const [studentDashboard, setStudentDashboard] =
    useState<StudentDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notificationError, setNotificationError] = useState("");

  useEffect(() => {
    let active = true;

    if (["SUPER_ADMIN", "ADMIN", "REGISTRAR"].includes(user?.role ?? "")) {
      api
        .get<AdminDashboard>("/admin/dashboard")
        .then((response) => {
          if (active) setAdminDashboard(response.data);
        })
        .catch(() => {
          if (active) setError("Unable to load dashboard data");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (user?.role === "STUDENT") {
      Promise.all([
        api.get<{ student: StudentDashboard["student"] }>("/students/me"),
        api.get<StudentDashboard["cgpa"]>("/academic-records/me/cgpa"),
        api.get<{ results: unknown[] }>("/results/me"),
        api.get<{ notifications: DashboardNotification[] }>("/notifications"),
      ])
        .then(([profile, cgpa, results, notifications]) => {
          if (active) {
            setStudentDashboard({
              student: profile.data.student,
              cgpa: cgpa.data,
              publishedResultCount: results.data.results.length,
              notifications: notifications.data.notifications,
            });
          }
        })
        .catch(() => {
          if (active) setError("Unable to load your student dashboard");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      Promise.resolve().then(() => {
        if (active) {
          setError("A dashboard is not configured for this account role yet.");
          setLoading(false);
        }
      });
    }

    return () => {
      active = false;
    };
  }, [user?.role]);

  const displayName = user?.email.split("@")[0] ?? "there";

  const openNotification = async (
    notification: DashboardNotification,
  ) => {
    try {
      if (!notification.readAt) {
        await api.patch(`/notifications/${notification.id}/read`);
        setStudentDashboard((current) =>
          current
            ? {
                ...current,
                notifications: current.notifications.map((item) =>
                  item.id === notification.id
                    ? { ...item, readAt: new Date().toISOString() }
                    : item,
                ),
              }
            : current,
        );
      }
      navigate(notification.link);
    } catch {
      setNotificationError('Unable to open this notification. Please try again.');
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          {loading ? (
            <section className="student-panel empty-state">
              <strong>Loading dashboard data...</strong>
            </section>
          ) : error ? (
            <div className="login-error" role="alert">
              {error}
            </div>
          ) : studentDashboard ? (
            <>
              <section className="welcome-section">
                <div>
                  <h1>Welcome, {studentDashboard.student.firstName}</h1>
                  <p>
                    {studentDashboard.student.matricule}
                    {" · "}
                    {studentDashboard.student.isCurrentlyEnrolled
                      ? "Currently enrolled"
                      : "Not currently enrolled"}
                  </p>
                </div>
                <Link className="primary-button" to="/profile">
                  View Profile
                </Link>
              </section>

              <section className="statistics-grid">
                <StatCard
                  title="Cumulative GPA"
                  value={studentDashboard.cgpa.gpa.toFixed(2)}
                  description="Based on published results"
                  icon="★"
                />
                <StatCard
                  title="Completed Credits"
                  value={`${studentDashboard.cgpa.totalCredits}`}
                  description="Credits from published courses"
                  icon="▤"
                />
                <StatCard
                  title="Published Results"
                  value={`${studentDashboard.publishedResultCount}`}
                  description="Available in your results page"
                  icon="▥"
                />
              </section>

              <section className="dashboard-panel dashboard-notifications">
                <div className="panel-heading">
                  <h3>Notifications</h3>
                  <span>
                    {
                      studentDashboard.notifications.filter(
                        (notification) => !notification.readAt,
                      ).length
                    }{' '}
                    unread
                  </span>
                </div>
                {notificationError && (
                  <div className="login-error" role="alert">
                    {notificationError}
                  </div>
                )}
                {studentDashboard.notifications.length === 0 ? (
                  <p className="notification-empty">
                    You have no notifications yet.
                  </p>
                ) : (
                  <div className="dashboard-notification-list">
                    {studentDashboard.notifications.slice(0, 5).map((notification) => (
                      <article
                        className={`dashboard-notification ${
                          notification.readAt ? '' : 'unread'
                        }`}
                        key={notification.id}
                      >
                        <div>
                          <strong>{notification.title}</strong>
                          <p>{notification.message}</p>
                          <time dateTime={notification.createdAt}>
                            {new Date(
                              notification.createdAt,
                            ).toLocaleString()}
                          </time>
                        </div>
                        <button
                          className="quick-action-link notification-open"
                          type="button"
                          onClick={() =>
                            void openNotification(notification)
                          }
                        >
                          View result
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="dashboard-panel dashboard-student-action">
                <div className="panel-heading">
                  <h3>Academic Records</h3>
                  <span>Your latest published grades and transcript</span>
                </div>
                <Link className="quick-action-link" to="/results">
                  View my results and transcript
                </Link>
              </section>
            </>
          ) : adminDashboard ? (
            <>
              <section className="welcome-section">
                <div>
                  <h1>Welcome back, {displayName}</h1>
                  <p>Live overview from SHIBUST records.</p>
                </div>
                <span className="academic-badge">
                  Updated{" "}
                  {new Date(adminDashboard.generatedAt).toLocaleString()}
                </span>
              </section>

              <section className="statistics-grid">
                {adminCards(adminDashboard.statistics).map((stat) => (
                  <StatCard
                    key={stat.title}
                    {...stat}
                    value={`${stat.value}`}
                  />
                ))}
              </section>

              <section className="dashboard-bottom">
                <RecentActivities
                  activities={adminDashboard.recentActivities}
                />

                <section className="dashboard-panel quick-actions">
                  <div className="panel-heading">
                    <h3>Quick Actions</h3>
                    <span>Go to a management area</span>
                  </div>
                  <Link className="quick-action-link" to="/students">
                    Manage students
                  </Link>
                  <Link className="quick-action-link" to="/examinations">
                    Manage examinations
                  </Link>
                  <Link className="quick-action-link" to="/results">
                    Review results
                  </Link>
                </section>
              </section>
            </>
          ) : (
            <div className="login-error" role="alert">
              Dashboard data is unavailable.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
