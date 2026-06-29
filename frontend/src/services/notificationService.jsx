// Notification endpoints (/api/notifications*).
// Added alongside the other domain services so every fetch call lives in
// services/ as required.
import { request } from "./api.jsx";

export function getNotifications() {
  return request("/api/notifications");
}

export function markNotificationRead(notificationID) {
  return request("/api/notifications/" + notificationID + "/read", { method: "POST" });
}

export function markAllNotificationsRead() {
  return request("/api/notifications/read-all", { method: "POST" });
}
