export interface DashboardActivity {
  id: string;
  title: string;
  description: string;
  occurredAt: string;
}

export default function RecentActivities({
  activities,
}: {
  activities: DashboardActivity[];
}) {
  return (
    <section className="dashboard-panel">
      <div className="panel-heading">
        <h3>Recent Activities</h3>
        <span>Latest system events</span>
      </div>

      <div className="activity-list">
        {activities.length === 0 ? (
          <p className="activity-empty">No recent activity to show.</p>
        ) : (
          activities.map((activity) => (
            <article className="activity-item" key={activity.id}>
              <div className="activity-dot" />

              <div className="activity-content">
                <strong>{activity.title}</strong>
                <p>{activity.description}</p>
              </div>

              <time className="activity-time" dateTime={activity.occurredAt}>
                {new Date(activity.occurredAt).toLocaleString()}
              </time>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
