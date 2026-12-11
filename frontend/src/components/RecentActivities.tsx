
const activities = [
  {
    title: 'New student registered',
    description: 'A student record was created.',
    time: 'Today',
  },
  {
    title: 'Course updated',
    description: 'An academic course was updated.',
    time: 'Today',
  },
  {
    title: 'Payment recorded',
    description: 'A student payment was recorded.',
    time: 'Yesterday',
  },
];

export default function RecentActivities() {
  return (
    <section className="dashboard-panel">
      <div className="panel-heading">
        <h3>Recent Activities</h3>
        <span>Latest system events</span>
      </div>

      <div className="activity-list">
        {activities.map((activity, index) => (
          <article className="activity-item" key={index}>
            <div className="activity-dot" />

            <div className="activity-content">
              <strong>{activity.title}</strong>
              <p>{activity.description}</p>
            </div>

            <span className="activity-time">{activity.time}</span>
          </article>
        ))}
      </div>
    </section>
  );
}
