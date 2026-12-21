import axios from "axios";
import { useEffect, useState, type FormEvent } from "react";

import Sidebar from "../../../components/layout/Sidebar";
import Topbar from "../../../components/layout/Topbar";
import api from "../../../services/api";
import { useAuth } from "../../auth/AuthContext";

interface SuperAdminUser {
  id: string;
  email: string;
  role: string;
  status: string;
  lastLoginAt: string | null;
  suspendedUntil: string | null;
  archivedAt: string | null;
  profilePhotoUrl?: string | null;
  profile?: {
    id: string;
    matricule: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    gender: string;
    dateOfBirth: string;
    phone: string;
    department: string;
    programme: string;
    level: string;
    admissionYear: number;
    isCurrentlyEnrolled: boolean;
  } | null;
}

interface DashboardData {
  totalUsers: number;
  totalStudents: number;
  activeUsers: number;
  activeSessions: number;
  database: string;
}

interface SuperAdminData {
  dashboard: DashboardData;
  users: SuperAdminUser[];
}

type SuspensionUnit = "hours" | "days" | "weeks";

function isSuspensionUnit(value: string): value is SuspensionUnit {
  return value === "hours" || value === "days" || value === "weeks";
}

async function loadSuperAdminData(): Promise<SuperAdminData> {
  const [dashboardResponse, usersResponse] = await Promise.all([
    api.get<DashboardData>("/super-admin/dashboard"),
    api.get<{ users: SuperAdminUser[] }>("/super-admin/users"),
  ]);
  return {
    dashboard: dashboardResponse.data,
    users: usersResponse.data.users,
  };
}

export default function SuperAdminPage() {
  const { user: currentUser } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [users, setUsers] = useState<SuperAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [suspendingUserId, setSuspendingUserId] = useState<string | null>(null);
  const [duration, setDuration] = useState("1");
  const [unit, setUnit] = useState<SuspensionUnit>("days");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<SuperAdminUser | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [newUserRole, setNewUserRole] = useState("LECTURER");
  const [newUserPassword, setNewUserPassword] = useState("");

  useEffect(() => {
    let active = true;
    loadSuperAdminData()
      .then((data) => {
        if (active) {
          setDashboard(data.dashboard);
          setUsers(data.users);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load super admin data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshData = async () => {
    const data = await loadSuperAdminData();
    setDashboard(data.dashboard);
    setUsers(data.users);
  };

  const displayActionError = (requestError: unknown, fallback: string) => {
    const message = axios.isAxiosError(requestError)
      ? requestError.response?.data?.message
      : null;
    setActionError(
      typeof message === "string"
        ? message
        : Array.isArray(message)
          ? message.join(", ")
          : fallback,
    );
    setActionMessage("");
  };

  const handleSuspend = async (target: SuperAdminUser) => {
    const amount = Number(duration);
    if (!Number.isSafeInteger(amount) || amount < 1) {
      setActionError("Enter a whole number greater than zero.");
      return;
    }

    setBusyUserId(target.id);
    setActionError("");
    setActionMessage("");
    try {
      await api.post(`/super-admin/users/${target.id}/suspend`, {
        duration: amount,
        unit,
      });
      await refreshData();
      setSuspendingUserId(null);
      setActionMessage(`${target.email} is suspended for ${amount} ${unit}.`);
    } catch (requestError: unknown) {
      displayActionError(requestError, "Unable to suspend this account.");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDelete = async (target: SuperAdminUser) => {
    if (
      !window.confirm(
        `Permanently delete ${target.email}? This will also remove linked student records and cannot be undone.`,
      )
    ) {
      return;
    }

    setBusyUserId(target.id);
    setActionError("");
    setActionMessage("");
    try {
      await api.delete(`/super-admin/users/${target.id}`);
      await refreshData();
      setActionMessage(`${target.email} has been permanently deleted.`);
      if (selectedUser?.id === target.id) setSelectedUser(null);
    } catch (requestError: unknown) {
      displayActionError(requestError, "Unable to archive this account.");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRestore = async (target: SuperAdminUser) => {
    const isArchived = Boolean(target.archivedAt);
    const shouldRestore = window.confirm(
      isArchived
        ? `Restore ${target.email} from the archive?`
        : `Restore access for ${target.email}? They will need to sign in again.`,
    );
    if (!shouldRestore) return;

    setBusyUserId(target.id);
    setActionError("");
    setActionMessage("");
    try {
      if (isArchived) {
        await api.post(`/super-admin/users/${target.id}/restore`);
      } else {
        await api.patch(`/super-admin/users/${target.id}/status`, {
          status: "ACTIVE",
        });
      }
      await refreshData();
      setActionMessage(`${target.email} has been restored.`);
    } catch (requestError: unknown) {
      displayActionError(requestError, "Unable to restore this account.");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleViewProfile = async (target: SuperAdminUser) => {
    try {
      const response = await api.get<{ user: SuperAdminUser }>(
        `/super-admin/users/${target.id}`,
      );
      setSelectedUser(response.data.user);
      setActionError("");
    } catch (requestError: unknown) {
      displayActionError(requestError, "Unable to load this user profile.");
    }
  };

  const handleAddUser = async (event: FormEvent) => {
    event.preventDefault();
    setBusyUserId("new");
    setActionError("");
    setActionMessage("");
    try {
      await api.post("/super-admin/users", {
        email: newUserEmail,
        phone: newUserPhone,
        role: newUserRole,
        temporaryPassword: newUserPassword,
      });
      await refreshData();
      setShowAddUser(false);
      setNewUserEmail("");
      setNewUserPhone("");
      setNewUserPassword("");
      setActionMessage("User account created successfully.");
    } catch (requestError: unknown) {
      displayActionError(requestError, "Unable to create this user.");
    } finally {
      setBusyUserId(null);
    }
  };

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
            <button
              className="primary-button"
              type="button"
              onClick={() => setShowAddUser(true)}
            >
              + Add User
            </button>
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
              {actionError && (
                <div
                  className="login-error"
                  role="alert"
                  style={{ marginBottom: 16 }}
                >
                  {actionError}
                </div>
              )}
              {actionMessage && (
                <p className="success-message" role="status">
                  {actionMessage}
                </p>
              )}

              {showAddUser && (
                <section className="student-panel">
                  <div className="panel-heading">
                    <h3>Add System User</h3>
                    <span>Create an active account and give it a system role.</span>
                  </div>
                  <form className="form-grid" onSubmit={handleAddUser}>
                    <label className="form-field">
                      <span>Email address</span>
                      <input
                        type="email"
                        value={newUserEmail}
                        onChange={(event) => setNewUserEmail(event.target.value)}
                        required
                      />
                    </label>
                    <label className="form-field">
                      <span>Phone number</span>
                      <input
                        type="tel"
                        value={newUserPhone}
                        onChange={(event) => setNewUserPhone(event.target.value)}
                        maxLength={30}
                        required
                      />
                    </label>
                    <label className="form-field">
                      <span>Role</span>
                      <select
                        value={newUserRole}
                        onChange={(event) => setNewUserRole(event.target.value)}
                      >
                        <option value="LECTURER">Lecturer</option>
                        <option value="HOD">HOD</option>
                        <option value="REGISTRAR">Registrar</option>
                        <option value="ADMIN">Admin</option>
                        <option value="FINANCE">Finance</option>
                        <option value="STUDENT">Student</option>
                      </select>
                    </label>
                    <label className="form-field">
                      <span>Temporary password</span>
                      <input
                        type="password"
                        minLength={8}
                        value={newUserPassword}
                        onChange={(event) => setNewUserPassword(event.target.value)}
                        required
                      />
                    </label>
                    <div className="form-actions">
                      <button
                        className="cancel-button"
                        type="button"
                        onClick={() => setShowAddUser(false)}
                      >
                        Cancel
                      </button>
                      <button
                        className="primary-button"
                        type="submit"
                        disabled={busyUserId === "new"}
                      >
                        Add User
                      </button>
                    </div>
                  </form>
                </section>
              )}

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

              {selectedUser && (
                <section className="student-panel profile-section">
                  <div className="profile-section-heading">
                    <div>
                      <span>USER PROFILE</span>
                      <h2>{selectedUser.email}</h2>
                    </div>
                    {selectedUser.profilePhotoUrl && (
                      <img
                        className="super-admin-profile-photo"
                        src={selectedUser.profilePhotoUrl}
                        alt="User profile"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={() => setSelectedUser(null)}
                    >
                      Close
                    </button>
                  </div>
                  <dl className="profile-details">
                    <div><dt>Role</dt><dd>{selectedUser.role}</dd></div>
                    <div><dt>Account Status</dt><dd>{selectedUser.status}</dd></div>
                    <div>
                      <dt>Last Login</dt>
                      <dd>{selectedUser.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleString() : "Never"}</dd>
                    </div>
                    {selectedUser.profile ? (
                      <>
                        <div><dt>Matricule</dt><dd>{selectedUser.profile.matricule}</dd></div>
                        <div><dt>Name</dt><dd>{[selectedUser.profile.firstName, selectedUser.profile.middleName, selectedUser.profile.lastName].filter(Boolean).join(" ")}</dd></div>
                        <div><dt>Department</dt><dd>{selectedUser.profile.department}</dd></div>
                        <div><dt>Programme</dt><dd>{selectedUser.profile.programme}</dd></div>
                        <div><dt>Level</dt><dd>{selectedUser.profile.level.replaceAll("_", " ")}</dd></div>
                        <div><dt>Phone</dt><dd>{selectedUser.profile.phone}</dd></div>
                      </>
                    ) : (
                      <div><dt>Profile</dt><dd>Account profile; no linked student record</dd></div>
                    )}
                  </dl>
                </section>
              )}

              <section className="student-panel">
                <div className="panel-heading">
                  <h3>System Status</h3>
                  <span>
                    Database: {dashboard?.database ?? "unknown"} · Students:{" "}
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
                        <th>Account Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((target) => {
                        const isCurrentUser = target.id === currentUser?.id;
                        const isArchived = Boolean(target.archivedAt);
                        const isSuspended = target.status === "SUSPENDED";

                        return (
                          <tr key={target.id}>
                            <td>{target.email}</td>
                            <td>{target.role}</td>
                            <td>
                              <span
                                className={`status-badge ${
                                  isArchived
                                    ? "archived"
                                    : target.status.toLowerCase()
                                }`}
                              >
                                {isArchived ? "Archived" : target.status}
                              </span>
                              {isSuspended && target.suspendedUntil && (
                                <small className="user-status-detail">
                                  Until{" "}
                                  {new Date(
                                    target.suspendedUntil,
                                  ).toLocaleString()}
                                </small>
                              )}
                            </td>
                            <td>
                              {target.lastLoginAt
                                ? new Date(target.lastLoginAt).toLocaleString()
                                : "Never"}
                            </td>
                            <td className="super-admin-actions">
                              {isCurrentUser ? (
                                <div className="user-action-buttons">
                                  <button
                                    className="user-action-button secondary"
                                    type="button"
                                    onClick={() => void handleViewProfile(target)}
                                  >
                                    View
                                  </button>
                                  <span>Current account</span>
                                </div>
                              ) : (
                                <>
                                  {suspendingUserId === target.id &&
                                  !isArchived ? (
                                    <form
                                      className="suspension-form"
                                      onSubmit={(event) => {
                                        event.preventDefault();
                                        void handleSuspend(target);
                                      }}
                                    >
                                      <label>
                                        <span className="visually-hidden">
                                          Suspension duration
                                        </span>
                                        <input
                                          type="number"
                                          min="1"
                                          step="1"
                                          value={duration}
                                          onChange={(event) =>
                                            setDuration(event.target.value)
                                          }
                                          required
                                        />
                                      </label>
                                      <label>
                                        <span className="visually-hidden">
                                          Suspension unit
                                        </span>
                                        <select
                                          value={unit}
                                          onChange={(event) => {
                                            if (
                                              isSuspensionUnit(
                                                event.target.value,
                                              )
                                            ) {
                                              setUnit(event.target.value);
                                            }
                                          }}
                                        >
                                          <option value="hours">Hours</option>
                                          <option value="days">Days</option>
                                          <option value="weeks">Weeks</option>
                                        </select>
                                      </label>
                                      <button
                                        className="user-action-button"
                                        type="submit"
                                        disabled={busyUserId === target.id}
                                      >
                                        Suspend
                                      </button>
                                      <button
                                        className="user-action-button secondary"
                                        type="button"
                                        onClick={() =>
                                          setSuspendingUserId(null)
                                        }
                                      >
                                        Cancel
                                      </button>
                                    </form>
                                  ) : (
                                    <div className="user-action-buttons">
                                      <button
                                        className="user-action-button secondary"
                                        type="button"
                                        onClick={() => void handleViewProfile(target)}
                                      >
                                        View
                                      </button>
                                      {!isArchived && (
                                        <>
                                          <button
                                            className="user-action-button"
                                            type="button"
                                            onClick={() => {
                                              setActionError("");
                                              setSuspendingUserId(target.id);
                                            }}
                                            disabled={busyUserId === target.id}
                                          >
                                            Suspend
                                          </button>
                                          {isSuspended && (
                                            <button
                                              className="user-action-button secondary"
                                              type="button"
                                              onClick={() =>
                                                void handleRestore(target)
                                              }
                                              disabled={
                                                busyUserId === target.id
                                              }
                                            >
                                              Restore access
                                            </button>
                                          )}
                                          <button
                                            className="user-action-button danger"
                                            type="button"
                                            onClick={() =>
                                              void handleDelete(target)
                                            }
                                            disabled={busyUserId === target.id}
                                          >
                                            Delete
                                          </button>
                                        </>
                                      )}
                                      {isArchived && (
                                        <>
                                          <button
                                            className="user-action-button secondary"
                                            type="button"
                                            onClick={() =>
                                              void handleRestore(target)
                                            }
                                            disabled={busyUserId === target.id}
                                          >
                                            Restore account
                                          </button>
                                          <button
                                            className="user-action-button danger"
                                            type="button"
                                            onClick={() => void handleDelete(target)}
                                            disabled={busyUserId === target.id}
                                          >
                                            Delete
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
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
