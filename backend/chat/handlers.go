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
	"social-network/backend/groups"
	"social-network/backend/notifications"
	"social-network/backend/users"
	ws "social-network/backend/websocket"
)

type Handler struct {
	Messages      *Repository
	Follows       *follow.Repository
	Groups        *groups.Repository
	Users         *users.Repository
	Notifications *notifications.Repository
	Hub           *ws.Hub
}

type sendMessageRequest struct {
	Content string `json:"content"`
}

const defaultMessagePageSize = 10

func NewHandler(messages *Repository, follows *follow.Repository, userRepo *users.Repository, groupRepo *groups.Repository, notificationRepo *notifications.Repository, hub *ws.Hub) *Handler {
	return &Handler{
		Messages:      messages,
		Follows:       follows,
		Groups:        groupRepo,
		Users:         userRepo,
		Notifications: notificationRepo,
		Hub:           hub,
	}
}

func (h *Handler) ListPrivateConversations(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	conversations, err := h.Messages.ListPrivateConversations(currentUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load conversations")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"conversations": conversations,
	})
}

func (h *Handler) GetPrivateMessages(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetUserID, err := extractRouteID(r)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if err := h.ensureMessageAllowed(currentUserID, targetUserID); err != nil {
		handleChatError(w, err)
		return
	}

	limit := parsePositiveInt(r.URL.Query().Get("limit"), defaultMessagePageSize)
	offset := parsePositiveInt(r.URL.Query().Get("offset"), 0)
	messages, err := h.Messages.ListBetweenUsersPage(currentUserID, targetUserID, limit+1, offset)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load messages")
		return
	}

	hasMore := len(messages) > limit
	if hasMore {
		messages = messages[1:]
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"messages": messages,
		"has_more": hasMore,
		"limit":    limit,
		"offset":   offset,
	})
}

func (h *Handler) SendPrivateMessage(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetUserID, err := extractRouteID(r)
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
	if err := h.notifyPrivateMessageSent(currentUserID, targetUserID, message.ID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to create notification")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"message": message,
	})
}

func (h *Handler) notifyPrivateMessageSent(senderID, receiverID, messageID int64) error {
	if h.Notifications == nil || senderID == receiverID {
		return nil
	}

	sender, err := h.Users.GetByID(senderID)
	if err != nil {
		return err
	}

	notification, err := h.Notifications.CreateWithResult(notifications.CreateParams{
		RecipientID: receiverID,
		ActorID:     &senderID,
		Type:        "private_message",
		Title:       "Private message",
		Message:     displayChatName(sender.Nickname, sender.FirstName, sender.LastName, sender.Email) + " sent you a private message.",
		EntityType:  "private_message",
		EntityID:    messageID,
	})
	if err != nil {
		return err
	}

	if h.Hub != nil {
		h.Hub.SendNotification(receiverID, notification)
	}
	return nil
}

func (h *Handler) GetGroupMessages(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := extractRouteID(r)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	if err := h.ensureGroupMessageAllowed(currentUserID, groupID); err != nil {
		handleChatError(w, err)
		return
	}

	messages, err := h.Messages.ListGroupMessages(groupID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load group messages")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"messages": messages,
	})
}

func (h *Handler) SendGroupMessage(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := extractRouteID(r)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	if err := h.ensureGroupMessageAllowed(currentUserID, groupID); err != nil {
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

	message, err := h.Messages.CreateGroupMessage(groupID, currentUserID, req.Content)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to send group message")
		return
	}

	h.Hub.SendGroupMessage(groupID, currentUserID, message)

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

	currentFollowsTarget, err := h.Follows.IsFollowing(currentUserID, targetUserID)
	if err != nil {
		return err
	}
	targetFollowsCurrent, err := h.Follows.IsFollowing(targetUserID, currentUserID)
	if err != nil {
		return err
	}
	if !currentFollowsTarget && !targetFollowsCurrent {
		return errFollowRequired
	}

	return nil
}

func (h *Handler) ensureGroupMessageAllowed(currentUserID, groupID int64) error {
	exists, err := h.Groups.GroupExists(groupID)
	if err != nil {
		return err
	}
	if !exists {
		return errGroupNotFound
	}

	isMember, err := h.Groups.IsMember(groupID, currentUserID)
	if err != nil {
		return err
	}
	if !isMember {
		return errGroupMembershipRequired
	}

	return nil
}

var (
	errFollowRequired          = errors.New("one user must follow the other to send messages")
	errUserNotFound            = errors.New("user not found")
	errGroupNotFound           = errors.New("group not found")
	errGroupMembershipRequired = errors.New("only group members can access this chat")
)

func handleChatError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, errFollowRequired), errors.Is(err, errGroupMembershipRequired):
		writeJSONError(w, http.StatusForbidden, err.Error())
	case errors.Is(err, errUserNotFound), errors.Is(err, errGroupNotFound):
		writeJSONError(w, http.StatusNotFound, err.Error())
	default:
		writeJSONError(w, http.StatusInternalServerError, "failed to process chat request")
	}
}

func extractRouteID(r *http.Request) (int64, error) {
	return strconv.ParseInt(r.PathValue("id"), 10, 64)
}

func parsePositiveInt(value string, fallback int) int {
	parsed, err := strconv.Atoi(value)
	if err != nil || parsed < 0 {
		return fallback
	}
	return parsed
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
