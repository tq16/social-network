// Private messaging endpoints.
import { request } from "./api.jsx";
import { CHAT_PAGE_SIZE } from "../utils/helpers.jsx";

export function getPrivateConversations() {
  return request("/messages/private/conversations");
}

export function getPrivateMessages(targetUserID, { limit = CHAT_PAGE_SIZE, offset = 0 } = {}) {
  return request(`/messages/private/${targetUserID}?limit=${limit}&offset=${offset}`);
}

export function sendPrivateMessage(targetUserID, body) {
  return request(`/messages/private/${targetUserID}`, { method: "POST", body });
}
