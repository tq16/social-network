// Gate for authenticated-only pages. When there's no user it renders nothing
// (the redirect to /login is handled by the router effect in AppRoutes, which
// preserves the original behavior).
export function ProtectedRoute({ currentUser, fallback = null, children }) {
  if (!currentUser) {
    return fallback;
  }
  return children;
}
