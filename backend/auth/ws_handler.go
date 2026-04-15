package auth

// ws_handler.go — drop this into your existing backend/auth/ folder.
// Adds WSHandler to the existing Handler struct.
// No changes needed to middleware.go, cookie.go, or sessions/.

import (
	"net/http"

	ws "social-network/backend/websocket"
)

// WSHandler upgrades the HTTP connection to WebSocket.
// It is protected by RequireAuth, so UserIDFromContext is guaranteed to succeed.
//
// Route registered in main.go:
//
//	mux.Handle("GET /ws", authMiddleware.RequireAuth(http.HandlerFunc(authHandler.WSHandler)))
//
// React frontend connects with:
//
//	const socket = new WebSocket("ws://localhost:8080/ws")
//
// The browser automatically sends the session_id cookie on the upgrade request.
func (h *Handler) WSHandler(w http.ResponseWriter, r *http.Request) {
	userID, ok := UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	ws.ServeWS(h.Hub, w, r, userID)
}
