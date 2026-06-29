// Authentication endpoints: /auth/* (session, login, register, logout).
import { request } from "./api.jsx";

export function getMe() {
  return request("/auth/me");
}

export function login(loginForm) {
  return request("/auth/login", { method: "POST", body: loginForm });
}

export function register(formData) {
  return request("/auth/register", { method: "POST", body: formData });
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}
