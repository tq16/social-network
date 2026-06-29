// Feed, posts and post-comment endpoints.
import { request } from "./api.jsx";

export function getFeed() {
  return request("/feed");
}

export function getUserPosts(userID) {
  return request(`/users/${userID}/posts`);
}

export function getPost(postID) {
  return request(`/posts/${postID}`);
}

export function createPost(formData) {
  return request("/posts", { method: "POST", body: formData });
}

export function deletePost(postID) {
  return request(`/posts/${postID}`, { method: "DELETE" });
}

export function getComments(postID) {
  return request(`/posts/${postID}/comments`);
}

export function createComment(postID, formData) {
  return request(`/posts/${postID}/comments`, { method: "POST", body: formData });
}
