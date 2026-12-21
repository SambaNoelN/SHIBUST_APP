import { useEffect, useState } from 'react';

import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';
import api from '../../../services/api';

interface SuperAdminUser {
  id: string;
  email: string;
  role: string;
  status: string;
  lastLoginAt: string | null;
}

interface DashboardData {
  totalUsers: number;
  totalStudents: number;
  activeUsers: number;
  activeSessions: number;
  database: string;
}

export default function SuperAdminPage() {
  const [dashboard, setDashboard] =
    useState<DashboardData | null>(null);
  const [users, setUsers] = useState<SuperAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<DashboardData>('/super-admin/dashboard'),
      api.get<{ users: SuperAdminUser[] }>(
        '/super-admin/users',
      ),
    ])
      .then(([dashboardResponse, usersResponse]) => {
        setDashboard(dashboardResponse.data);
        setUsers(usersResponse.data.users);
      })
      .catch(() => setError('Unable to load super admin data'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>Super Admin</h1>
              <p>Manage users, account access and system health.</p>
            </div>
          </section>

          {loading ? (
            <div className="student-panel">
              <div className="empty-state">
                <strong>Loading system data...</strong>
              </div>
            </div>
          ) : error ? (
            <div className="login-error" role="alert">
              {error}
            </div>
          ) : (
            <>
              <section className="student-summary results-summary">
                <div>
                  <span>Total Users</span>
                  <strong>{dashboard?.totalUsers ?? 0}</strong>
                </div>
                <div>
                  <span>Active Users</span>
                  <strong>{dashboard?.activeUsers ?? 0}</strong>
                </div>
                <div>
                  <span>Active Sessions</span>
                  <strong>{dashboard?.activeSessions ?? 0}</strong>
                </div>
              </section>

              <section className="student-panel">
                <div className="panel-heading">
                  <h3>System Status</h3>
                  <span>
                    Database: {dashboard?.database ?? 'unknown'} · Students:{' '}
                    {dashboard?.totalStudents ?? 0}
                  </span>
                </div>

                <div className="table-wrapper">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Last Login</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id}>
                          <td>{user.email}</td>
                          <td>{user.role}</td>
                          <td>
                            <span className="status-badge active">
                              {user.status}
                            </span>
                          </td>
                          <td>
                            {user.lastLoginAt
                              ? new Date(
                                  user.lastLoginAt,
                                ).toLocaleString()
                              : 'Never'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
