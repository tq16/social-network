// Activity center: tabbed notifications with category-specific actions.
import { useMemo, useState } from "react";

import { Avatar } from "../components/common/Avatar";
import { formatDate } from "../utils/helpers.jsx";

const TABS = [
  { id: "all", label: "All" },
  { id: "group", label: "Group" },
  { id: "follow", label: "Follow" },
  { id: "events", label: "Events" },
  { id: "chats", label: "Private Chats" },
  { id: "comments", label: "Comments" },
];

export function NotificationsPage({
  notifications,
  unreadNotifications,
  pendingRequests = [],
  groupInvitations = [],
  groupJoinRequests = [],
  loading,
  onMarkRead,
  onMarkAllRead,
  onRequestDecision,
  onInvitationDecision,
  onJoinRequestDecision,
  onOpenGroup,
  onOpenProfile,
  onOpenPost,
  onOpenChat,
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [selectedEventNotification, setSelectedEventNotification] = useState(null);
  const unreadItems = notifications.filter((notification) => !notification.is_read);
  const categorized = useMemo(
    () => notifications.map((notification) => ({ ...notification, category: categoryForNotification(notification) })),
    [notifications],
  );
  const visibleNotifications = activeTab === "all"
    ? categorized
    : categorized.filter((notification) => notification.category === activeTab);

  function handleCardClick(notification) {
    if (!notification.is_read) {
      void onMarkRead(notification.id);
    }
    if (notification.category === "group" && notification.entity_type === "group" && notification.entity_id) {
      onOpenGroup?.(notification.entity_id);
      return;
    }
    if (notification.category === "events" && notification.entity_type === "group_event") {
      setSelectedEventNotification(notification);
      return;
    }
    if (notification.category === "comments" && notification.entity_type === "post" && notification.entity_id) {
      onOpenPost?.(notification.entity_id);
      return;
    }
    if (notification.category === "follow" && notification.actor_id) {
      onOpenProfile?.(notification.actor_id);
      return;
    }
    if (notification.category === "chats" && notification.actor_id) {
      onOpenChat?.({ id: notification.actor_id, nickname: notification.actor_name });
    }
  }

  function actionsForNotification(notification) {
    const actions = [];
    const groupInvitation = groupInvitations.find(
      (invitation) => Number(invitation.group_id) === Number(notification.entity_id) && invitation.status === "pending",
    );
    const groupJoinRequest = groupJoinRequests.find(
      (request) =>
        Number(request.group_id) === Number(notification.entity_id) &&
        Number(request.requester_id) === Number(notification.actor_id) &&
        request.status === "pending",
    );
    const followRequest = pendingRequests.find(
      (request) => Number(request.requester_id) === Number(notification.actor_id) && request.status === "pending",
    );

    if (notification.type === "group_invitation" && groupInvitation) {
      actions.push(
        { label: "Accept", kind: "primary", onClick: () => onInvitationDecision?.(groupInvitation.id, "accept") },
        { label: "Decline", kind: "ghost", onClick: () => onInvitationDecision?.(groupInvitation.id, "reject") },
      );
    } else if (notification.type === "group_join_request" && groupJoinRequest) {
      actions.push(
        { label: "Accept", kind: "primary", onClick: () => onJoinRequestDecision?.(groupJoinRequest.id, "accept") },
        { label: "Reject", kind: "ghost", onClick: () => onJoinRequestDecision?.(groupJoinRequest.id, "reject") },
      );
    } else if (notification.type === "follow_request" && followRequest) {
      actions.push(
        { label: "Accept", kind: "primary", onClick: () => onRequestDecision?.(followRequest.id, "accept") },
        { label: "Decline", kind: "ghost", onClick: () => onRequestDecision?.(followRequest.id, "reject") },
      );
    } else if (notification.category === "group" && notification.entity_type === "group" && notification.entity_id) {
      actions.push({ label: "Open Group", kind: "ghost", onClick: () => onOpenGroup?.(notification.entity_id) });
    } else if (notification.category === "follow" && notification.actor_id) {
      actions.push({ label: "View Profile", kind: "ghost", onClick: () => onOpenProfile?.(notification.actor_id) });
    } else if (notification.category === "comments" && notification.entity_type === "post" && notification.entity_id) {
      actions.push({ label: "Open Post", kind: "ghost", onClick: () => onOpenPost?.(notification.entity_id) });
    } else if (notification.category === "events") {
      actions.push({ label: "View Event", kind: "ghost", onClick: () => setSelectedEventNotification(notification) });
    } else if (notification.category === "chats" && notification.actor_id) {
      actions.push({ label: "Open Chat", kind: "ghost", onClick: () => onOpenChat?.({ id: notification.actor_id, nickname: notification.actor_name }) });
    }

    if (!notification.is_read) {
      actions.push({ label: "Mark read", kind: "text", onClick: () => onMarkRead(notification.id) });
    }
    return actions;
  }

  return (
    <section className="notifications-page">
      <header className="notifications-hero">
        <div>
          <p className="eyebrow">Activity</p>
          <h2>Notifications</h2>
          <p>Stay updated with everything happening in your network.</p>
        </div>
        <button className="primary-button" type="button" onClick={onMarkAllRead} disabled={loading || unreadItems.length === 0}>
          Mark All as Read
        </button>
      </header>

      <nav className="notification-tabs" aria-label="Notification categories">
        {TABS.map((tab) => {
          const count = tab.id === "all"
            ? categorized.length
            : categorized.filter((notification) => notification.category === tab.id).length;
          return (
            <button
              className={activeTab === tab.id ? "notification-tab active" : "notification-tab"}
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              <span>{tab.label}</span>
              <small>{count}</small>
            </button>
          );
        })}
      </nav>

      <section className="notification-list-panel">
        <div className="notification-stack modern">
          {visibleNotifications.length === 0 ? (
            <NotificationEmptyState />
          ) : (
            visibleNotifications.map((notification) => (
              <NotificationCard
                notification={notification}
                actions={actionsForNotification(notification)}
                loading={loading}
                key={notification.id}
                onClick={() => handleCardClick(notification)}
              />
            ))
          )}
        </div>
      </section>

      {selectedEventNotification ? (
        <NotificationEventModal notification={selectedEventNotification} onClose={() => setSelectedEventNotification(null)} />
      ) : null}
    </section>
  );
}

function NotificationCard({ notification, actions, loading, onClick }) {
  return (
    <article className={notification.is_read ? "notification-card modern" : "notification-card modern unread"} onClick={onClick}>
      <div className="notification-row modern">
        <Avatar user={{ nickname: notification.actor_name || notification.title || "System" }} className="small" />
        <div className="notification-copy">
          <div className="notification-title-line">
            <h3>{notification.title}</h3>
            <span>{formatRelativeTime(notification.created_at)}</span>
          </div>
          <p>{notification.message}</p>
          <div className="notification-meta">
            <span>{notification.actor_name || "System"}</span>
            <span>{labelForCategory(notification.category)}</span>
            <span>{formatDate(notification.created_at)}</span>
          </div>
        </div>
        {!notification.is_read ? <span className="unread-dot" aria-label="Unread" /> : null}
      </div>

      {actions.length > 0 ? (
        <div className="notification-actions" onClick={(event) => event.stopPropagation()}>
          {actions.map((action) => (
            <button
              className={action.kind === "primary" ? "primary-button" : action.kind === "text" ? "text-button" : "ghost-button"}
              type="button"
              key={action.label}
              onClick={action.onClick}
              disabled={loading}
            >
              {action.label}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function NotificationEmptyState() {
  return (
    <div className="notification-empty-state">
      <span aria-hidden="true">✓</span>
      <h3>You're all caught up.</h3>
      <p>No notifications in this category yet.</p>
    </div>
  );
}

function NotificationEventModal({ notification, onClose }) {
  return (
    <div className="notification-event-backdrop" onMouseDown={onClose} role="presentation">
      <section className="notification-event-modal" role="dialog" aria-modal="true" aria-labelledby="notification-event-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close event notification">
          X
        </button>
        <p className="eyebrow">Event</p>
        <h3 id="notification-event-title">{notification.title}</h3>
        <p>{notification.message}</p>
        <div className="notification-meta">
          <span>{notification.actor_name || "System"}</span>
          <span>{formatDate(notification.created_at)}</span>
        </div>
      </section>
    </div>
  );
}

function categoryForNotification(notification) {
  const type = notification.type || "";
  const entityType = notification.entity_type || "";
  if (type.includes("group") || entityType === "group") {
    return type.includes("event") || entityType === "group_event" ? "events" : "group";
  }
  if (type.includes("follow")) {
    return "follow";
  }
  if (type.includes("message") || entityType === "private_message") {
    return "chats";
  }
  if (type.includes("comment") || entityType === "comment" || entityType === "post") {
    return "comments";
  }
  if (type.includes("event") || entityType.includes("event")) {
    return "events";
  }
  return "all";
}

function labelForCategory(category) {
  if (category === "chats") {
    return "Private Chats";
  }
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function formatRelativeTime(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  if (Number.isNaN(diff)) {
    return "";
  }
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) {
    return "Just now";
  }
  if (diff < hour) {
    return `${Math.floor(diff / minute)}m ago`;
  }
  if (diff < day) {
    return `${Math.floor(diff / hour)}h ago`;
  }
  if (diff < 2 * day) {
    return "Yesterday";
  }
  return `${Math.floor(diff / day)}d ago`;
}
