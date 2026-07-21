// Profile, user lookup, follow graph, and follow-request endpoints.
import { request } from "./api.jsx";

export function getMyProfile() {
  return request("/profile/me");
}

export function updateMyProfile(formData) {
  return request("/profile/me", { method: "PATCH", body: formData });
}

export function lookupUser(login) {
  return request(`/users/lookup?login=${encodeURIComponent(login)}`);
}

export function getProfile(userID) {
  return request(`/profiles/${userID}`);
}

export function getUsers() {
  return request("/users");
}

export function getUserList(userID, type) {
  return request(`/users/${userID}/${type}`);
}

export function getFollowers(userID) {
  return request(`/users/${userID}/followers`);
}

export function getFollowing(userID) {
  return request(`/users/${userID}/following`);
}

export function follow(userID) {
  return request(`/follow/${userID}`, { method: "POST" });
}

export function unfollow(userID) {
  return request(`/follow/${userID}`, { method: "DELETE" });
}

export function getFollowRequests() {
  return request("/follow-requests");
}

export function decideFollowRequest(requestID, action) {
  return request(`/follow-requests/${requestID}/${action}`, { method: "POST" });
}

export function getSelectedFollowers() {
  return request("/selected-followers");
}

export function addSelectedFollower(followerID) {
  return request(`/selected-followers/${followerID}`, { method: "POST" });
}

export function removeSelectedFollower(followerID) {
  return request(`/selected-followers/${followerID}`, { method: "DELETE" });
}
