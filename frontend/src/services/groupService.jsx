// All /api/group* endpoints: groups, members, events, posts, comments,
// invitations, join-requests and group chat.
import { request } from "./api.jsx";

export function getGroups() {
  return request("/api/groups");
}

export function getMyGroups() {
  return request("/api/groups/mine");
}

export function getGroup(groupID) {
  return request("/api/groups/" + groupID);
}

export function getGroupMembers(groupID) {
  return request("/api/groups/" + groupID + "/members");
}

export function getGroupEvents(groupID) {
  return request("/api/groups/" + groupID + "/events");
}

export function getGroupMessages(groupID) {
  return request("/api/groups/" + groupID + "/messages");
}

export function getGroupPosts(groupID) {
  return request("/api/groups/" + groupID + "/posts");
}

export function getGroupInvitations() {
  return request("/api/group-invitations");
}

export function getGroupJoinRequests() {
  return request("/api/group-join-requests");
}

export function getGroupPostComments(postID) {
  return request("/api/group-posts/" + postID + "/comments");
}

export function createGroup(body) {
  return request("/api/groups", { method: "POST", body });
}

export function requestJoinGroup(groupID) {
  return request("/api/groups/" + groupID + "/join-requests", { method: "POST" });
}

export function inviteToGroup(groupID, body) {
  return request("/api/groups/" + groupID + "/invite", { method: "POST", body });
}

export function decideInvitation(invitationID, action) {
  return request("/api/group-invitations/" + invitationID + "/" + action, { method: "POST" });
}

export function decideJoinRequest(requestID, action) {
  return request("/api/group-join-requests/" + requestID + "/" + action, { method: "POST" });
}

export function createGroupEvent(groupID, body) {
  return request("/api/groups/" + groupID + "/events", { method: "POST", body });
}

export function createGroupPost(groupID, formData) {
  return request("/api/groups/" + groupID + "/posts", { method: "POST", body: formData });
}

export function deleteGroupPost(postID) {
  return request("/api/group-posts/" + postID, { method: "DELETE" });
}

export function createGroupPostComment(postID, formData) {
  return request("/api/group-posts/" + postID + "/comments", { method: "POST", body: formData });
}

export function respondEvent(eventID, body) {
  return request("/api/group-events/" + eventID + "/respond", { method: "POST", body });
}

export function sendGroupMessage(groupID, body) {
  return request("/api/groups/" + groupID + "/messages", { method: "POST", body });
}
