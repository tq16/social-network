// Activity / notifications list.
import { formatDate } from "../utils/helpers.jsx";

export function NotificationsPage({
  notifications,
  unreadNotifications,
  loading,
  onMarkRead,
  onMarkAllRead,
}) {
  const unreadItems = notifications.filter((notification) => !notification.is_read);

  return (
    <section className="center-layout notifications-layout">
      <section className="feed-column">
        <article className="side-card notifications-panel">
          <div className="notification-header">
            <div>
              <p className="eyebrow">Activity</p>
              <h2>Notifications</h2>
              <p className="muted">
                {unreadNotifications > 0 ? `${unreadNotifications} unread` : "All caught up"}
              </p>
            </div>
            {unreadItems.length > 0 ? (
              <button className="primary-button" type="button" onClick={onMarkAllRead} disabled={loading}>
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="notification-stack">
            {notifications.length === 0 ? (
              <p className="muted">No notifications yet.</p>
            ) : (
              notifications.map((notification) => (
                <article
                  className={notification.is_read ? "notification-card" : "notification-card unread"}
                  key={notification.id}
                >
                  <div className="notification-row">
                    <span className="notification-icon" aria-hidden="true" />
                    <div>
                      <h3>{notification.title}</h3>
                      <p>{notification.message}</p>
                      <div className="notification-meta">
                        <span>{notification.actor_name || "System"}</span>
                        <span>{formatDate(notification.created_at)}</span>
                        <span>{notification.type}</span>
                      </div>
                    </div>
                    {!notification.is_read ? <span className="unread-dot" /> : null}
                  </div>
                  {!notification.is_read ? (
                    <button className="ghost-button" type="button" onClick={() => onMarkRead(notification.id)} disabled={loading}>
                      Mark as read
                    </button>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </section>
  );
}
