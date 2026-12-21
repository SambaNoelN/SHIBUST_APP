
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';

export default function Topbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName =
    user?.email?.split('@')[0] ?? 'Administrator';
  const initials =
    displayName.slice(0, 2).toUpperCase();

  return (
    <header className="topbar">
      <div>
        <p className="topbar-label">SHIBUST MANAGEMENT</p>
        <h2>Overview</h2>
      </div>

      <div className="topbar-actions">
        <button className="notification-button" aria-label="Notifications">
          ♧
        </button>

        <div className="topbar-profile">
          <div className="admin-avatar">{initials}</div>
          <div>
            <strong>{displayName}</strong>
            <span>{user?.role ?? 'User'}</span>
          </div>
          <button
            className="logout-button"
            type="button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
