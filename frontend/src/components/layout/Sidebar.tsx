
import { NavLink } from 'react-router-dom';

const navigation = [
  { label: 'Dashboard', path: '/', icon: '▦' },
  { label: 'Students', path: '/students', icon: '♙' },
  { label: 'Lecturers', path: '/lecturers', icon: '♟' },
  { label: 'Departments', path: '/departments', icon: '▤' },
  { label: 'Courses', path: '/courses', icon: '▧' },
  { label: 'Results', path: '/results', icon: '▥' },
  { label: 'Finance', path: '/finance', icon: '₣' },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo">S</div>
        <div>
          <h2>SHIBUST</h2>
          <span>University System</span>
        </div>
      </div>

      <div className="sidebar-section">MAIN MENU</div>

      <nav className="sidebar-nav">
        {navigation.map((item) => (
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
        <div className="admin-avatar">A</div>
        <div>
          <strong>System Admin</strong>
          <span>Administrator</span>
        </div>
      </div>
    </aside>
  );
}
