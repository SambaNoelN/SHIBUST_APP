
export default function Topbar() {
  return (
    <header className="topbar">
      <div>
        <p className="topbar-label">UNIVERSITY MANAGEMENT</p>
        <h2>Overview</h2>
      </div>

      <div className="topbar-actions">
        <button className="notification-button" aria-label="Notifications">
          ♧
        </button>

        <div className="topbar-profile">
          <div className="admin-avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <span>Super Admin</span>
          </div>
        </div>
      </div>
    </header>
  );
}
