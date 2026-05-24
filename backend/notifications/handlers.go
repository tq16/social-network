package notifications

import (
	"encoding/json"
	"net/http"
	"strconv"

	"social-network/backend/auth"
)

type Handler struct {
	Notifications *Repository
}

func NewHandler(repo *Repository) *Handler {
	return &Handler{Notifications: repo}
}

func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	items, unreadCount, err := h.Notifications.ListByRecipient(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load notifications")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"notifications": items,
		"unread_count":  unreadCount,
	})
}

func (h *Handler) MarkRead(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	notificationID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid notification id")
		return
	}

	if err := h.Notifications.MarkRead(notificationID, userID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to mark notification as read")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"message": "notification marked as read"})
}

func (h *Handler) MarkAllRead(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	if err := h.Notifications.MarkAllRead(userID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to mark notifications as read")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"message": "all notifications marked as read"})
}

func parseRouteID(r *http.Request, key string) (int64, error) {
	return strconv.ParseInt(r.PathValue(key), 10, 64)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
