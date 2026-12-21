
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import BrandLogo from '../BrandLogo';

const navigation = [
  { label: 'Dashboard', path: '/', icon: '▦' },
  { label: 'Students', path: '/students', icon: '♙' },
  { label: 'Lecturers', path: '/lecturers', icon: '♟' },
  { label: 'Departments', path: '/departments', icon: '▤' },
  { label: 'Courses', path: '/courses', icon: '▧' },
  { label: 'Examinations', path: '/examinations', icon: '◫' },
  { label: 'Results', path: '/results', icon: '▥' },
  { label: 'Finance', path: '/finance', icon: '₣' },
  { label: 'Super Admin', path: '/super-admin', icon: '⚙' },
];

export default function Sidebar() {
  const { user } = useAuth();
  const menu =
    user?.role === 'STUDENT'
      ? [
          { label: 'Dashboard', path: '/', icon: '▦' },
          { label: 'My Profile', path: '/profile', icon: '♙' },
          { label: 'Results', path: '/results', icon: '▥' },
        ]
      : navigation;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <BrandLogo />
        <div>
          <h2>SHIBUST</h2>
          <span>Management System</span>
        </div>
      </div>

      <div className="sidebar-section">MAIN MENU</div>

      <nav className="sidebar-nav">
        {menu.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="admin-avatar">
          {user?.email[0]?.toUpperCase() ?? 'A'}
          {user?.profilePhotoUrl && (
            <img
              src={user.profilePhotoUrl}
              alt=""
              referrerPolicy="no-referrer"
            />
          )}
        </div>
        <div>
          <strong>{user?.email ?? 'System Admin'}</strong>
          <span>{user?.role?.replaceAll('_', ' ') ?? 'Administrator'}</span>
        </div>
      </div>
    </aside>
  );
}
