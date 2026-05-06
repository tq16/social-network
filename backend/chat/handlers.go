package chat

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"social-network/backend/auth"
	"social-network/backend/follow"
	"social-network/backend/users"
	ws "social-network/backend/websocket"
)

type Handler struct {
	Messages *Repository
	Follows  *follow.Repository
	Users    *users.Repository
	Hub      *ws.Hub
}

type sendMessageRequest struct {
	Content string `json:"content"`
}

func NewHandler(messages *Repository, follows *follow.Repository, userRepo *users.Repository, hub *ws.Hub) *Handler {
	return &Handler{
		Messages: messages,
		Follows:  follows,
		Users:    userRepo,
		Hub:      hub,
	}
}

func (h *Handler) GetPrivateMessages(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetUserID, err := extractTargetUserID(r.URL.Path)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if err := h.ensureMessageAllowed(currentUserID, targetUserID); err != nil {
		handleChatError(w, err)
		return
	}

	messages, err := h.Messages.ListBetweenUsers(currentUserID, targetUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load messages")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"messages": messages,
	})
}

func (h *Handler) SendPrivateMessage(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetUserID, err := extractTargetUserID(r.URL.Path)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if err := h.ensureMessageAllowed(currentUserID, targetUserID); err != nil {
		handleChatError(w, err)
		return
	}

	var req sendMessageRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	req.Content = strings.TrimSpace(req.Content)
	if req.Content == "" {
		writeJSONError(w, http.StatusBadRequest, "message content is required")
		return
	}

	message, err := h.Messages.Create(currentUserID, targetUserID, req.Content)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to send message")
		return
	}

	h.Hub.SendPrivateMessage(targetUserID, message)

	writeJSON(w, http.StatusCreated, map[string]any{
		"message": message,
	})
}

func (h *Handler) ensureMessageAllowed(currentUserID, targetUserID int64) error {
	if currentUserID == targetUserID {
		return errors.New("you cannot message yourself")
	}

	if _, err := h.Users.GetByID(targetUserID); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return errUserNotFound
		}
		return err
	}

	isFollowing, err := h.Follows.IsFollowing(currentUserID, targetUserID)
	if err != nil {
		return err
	}
	if !isFollowing {
		return errFollowRequired
	}

	return nil
}

var (
	errFollowRequired = errors.New("only followers can message this user")
	errUserNotFound   = errors.New("user not found")
)

func handleChatError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, errFollowRequired):
		writeJSONError(w, http.StatusForbidden, err.Error())
	case errors.Is(err, errUserNotFound):
		writeJSONError(w, http.StatusNotFound, err.Error())
	default:
		writeJSONError(w, http.StatusInternalServerError, "failed to process chat request")
	}
}

func extractTargetUserID(path string) (int64, error) {
	id := strings.TrimPrefix(path, "/messages/private/")
	id = strings.Split(id, "/")[0]
	return strconv.ParseInt(id, 10, 64)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
