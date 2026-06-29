// Floating toast shown when a new private message arrives.
export function ChatNotification({ notification, onDismiss }) {
  return (
    <button className="chat-notification" type="button" onClick={onDismiss}>
      <span className="chat-notification-avatar">{notification.sender?.[0]?.toUpperCase() || "M"}</span>
      <span className="chat-notification-body">
        <strong>{notification.sender}</strong>
        <span>{notification.content}</span>
      </span>
    </button>
  );
}
