// Private messaging endpoints + websocket helper re-export.
import { request } from "./api.jsx";
import { CHAT_PAGE_SIZE } from "../utils/helpers.jsx";

// Re-export the websocket hook so chat consumers have a single entry point.
export { useWebSocket, MSG_TYPES, NOTIF_TYPES } from "../hooks/useWebSocket.jsx";

export function getPrivateMessages(targetUserID, { limit = CHAT_PAGE_SIZE, offset = 0 } = {}) {
  return request(`/messages/private/${targetUserID}?limit=${limit}&offset=${offset}`);
}

export function sendPrivateMessage(targetUserID, body) {
  return request(`/messages/private/${targetUserID}`, { method: "POST", body });
}
