package follow

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"social-network/backend/auth"
	"social-network/backend/notifications"
	"social-network/backend/users"
	ws "social-network/backend/websocket"
)

type Handler struct {
	Follows       *Repository
	Users         *users.Repository
	Notifications *notifications.Repository
	Hub           *ws.Hub
}

type socialUpdate struct {
	Action  string `json:"action"`
	ActorID int64  `json:"actor_id"`
}

func NewHandler(followRepo *Repository, userRepo *users.Repository, notificationRepo *notifications.Repository, hub *ws.Hub) *Handler {
	return &Handler{
		Follows:       followRepo,
		Users:         userRepo,
		Notifications: notificationRepo,
		Hub:           hub,
	}
}

func (h *Handler) FollowUser(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetUserID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if targetUserID == currentUserID {
		writeJSONError(w, http.StatusBadRequest, "you cannot follow yourself")
		return
	}

	targetUser, err := h.Users.GetByID(targetUserID)
	if err != nil {
		writeJSONError(w, http.StatusNotFound, "target user not found")
		return
	}

	isFollowing, err := h.Follows.IsFollowing(currentUserID, targetUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check follow state")
		return
	}
	if isFollowing {
		writeJSONError(w, http.StatusConflict, "already following this user")
		return
	}

	if !targetUser.IsPrivate {
		if err := h.Follows.CreateFollower(currentUserID, targetUserID); err != nil {
			if IsUniqueConstraintError(err) {
				writeJSONError(w, http.StatusConflict, "already following this user")
				return
			}
			writeJSONError(w, http.StatusInternalServerError, "failed to follow user")
			return
		}
		h.sendSocialUpdate(targetUserID, "followed", currentUserID)
		if err := h.notifyFollowCreated(currentUserID, targetUserID); err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to create notification")
			return
		}

		writeJSON(w, http.StatusCreated, map[string]any{
			"message": "followed user successfully",
			"status":  "following",
		})
		return
	}

	hasPending, err := h.Follows.HasPendingRequest(currentUserID, targetUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check follow request")
		return
	}
	if hasPending {
		writeJSONError(w, http.StatusConflict, "follow request already pending")
		return
	}

	if err := h.Follows.CreateOrResetFollowRequest(currentUserID, targetUserID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to create follow request")
		return
	}

	if h.Notifications != nil {
		requester, err := h.Users.GetByID(currentUserID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load requester")
			return
		}

		actorID := requester.ID
		notification, err := h.Notifications.CreateWithResult(notifications.CreateParams{
			RecipientID: targetUserID,
			ActorID:     &actorID,
			Type:        "follow_request",
			Title:       "New follow request",
			Message:     actorDisplayName(requester) + " wants to follow you.",
			EntityType:  "follow_request",
			EntityID:    currentUserID,
		})
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to create notification")
			return
		}
		h.sendNotification(notification)
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"message": "follow request sent",
		"status":  "pending",
	})
}

func (h *Handler) notifyFollowCreated(actorID, targetUserID int64) error {
	if h.Notifications == nil || actorID == targetUserID {
		return nil
	}

	actor, err := h.Users.GetByID(actorID)
	if err != nil {
		return err
	}

	notification, err := h.Notifications.CreateWithResult(notifications.CreateParams{
		RecipientID: targetUserID,
		ActorID:     &actorID,
		Type:        "follow",
		Title:       "New follower",
		Message:     actorDisplayName(actor) + " followed you.",
		EntityType:  "user",
		EntityID:    actorID,
	})
	if err != nil {
		return err
	}
	h.sendNotification(notification)
	return nil
}

func (h *Handler) sendNotification(notification notifications.Notification) {
	if h.Hub == nil {
		return
	}
	h.Hub.SendNotification(notification.RecipientID, notification)
}

func (h *Handler) UnfollowUser(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	targetUserID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if err := h.Follows.DeleteFollower(currentUserID, targetUserID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to unfollow user")
		return
	}
	h.sendSocialUpdate(targetUserID, "unfollowed", currentUserID)

	writeJSON(w, http.StatusOK, map[string]any{
		"message": "unfollowed user successfully",
	})
}

func (h *Handler) ListPendingRequests(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	requests, err := h.Follows.ListPendingRequests(currentUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load follow requests")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"requests": requests,
	})
}

func (h *Handler) AcceptRequest(w http.ResponseWriter, r *http.Request) {
	h.respondToFollowRequest(w, r, "accepted")
}

func (h *Handler) RejectRequest(w http.ResponseWriter, r *http.Request) {
	h.respondToFollowRequest(w, r, "rejected")
}

func (h *Handler) ListFollowers(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	userID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if err := h.ensureCanViewNetwork(currentUserID, userID); err != nil {
		handleFollowAccessError(w, err)
		return
	}

	users, err := h.Follows.ListFollowers(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load followers")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"followers": users,
	})
}

func (h *Handler) ListFollowing(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	userID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid user id")
		return
	}

	if err := h.ensureCanViewNetwork(currentUserID, userID); err != nil {
		handleFollowAccessError(w, err)
		return
	}

	users, err := h.Follows.ListFollowing(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load following users")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"following": users,
	})
}

func (h *Handler) ListUsers(w http.ResponseWriter, r *http.Request) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	users, err := h.Users.ListExcept(currentUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load users")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"users": users,
	})
}

func (h *Handler) ResolveUser(w http.ResponseWriter, r *http.Request) {
	login := strings.TrimSpace(r.URL.Query().Get("login"))
	if login == "" {
		writeJSONError(w, http.StatusBadRequest, "login query is required")
		return
	}

	user, err := h.Users.GetByIdentifier(login)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeJSONError(w, http.StatusNotFound, "user not found")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to load user")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"user": user,
	})
}

var (
	errPrivateProfile = errors.New("this profile is private")
	errUserNotFound   = errors.New("user not found")
)

func (h *Handler) ensureCanViewNetwork(currentUserID, targetUserID int64) error {
	if currentUserID == targetUserID {
		return nil
	}

	targetUser, err := h.Users.GetByID(targetUserID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return errUserNotFound
		}
		return err
	}
	if !targetUser.IsPrivate {
		return nil
	}

	isFollowing, err := h.Follows.IsFollowing(currentUserID, targetUserID)
	if err != nil {
		return err
	}
	if !isFollowing {
		return errPrivateProfile
	}
	return nil
}

func handleFollowAccessError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, errPrivateProfile):
		writeJSONError(w, http.StatusForbidden, err.Error())
	case errors.Is(err, errUserNotFound):
		writeJSONError(w, http.StatusNotFound, err.Error())
	default:
		writeJSONError(w, http.StatusInternalServerError, "failed to load users")
	}
}

func (h *Handler) respondToFollowRequest(w http.ResponseWriter, r *http.Request, status string) {
	currentUserID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	requestID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid request id")
		return
	}

	request, err := h.Follows.GetPendingRequestByID(requestID, currentUserID)
	if err != nil {
		if IsNotFound(err) {
			writeJSONError(w, http.StatusNotFound, "follow request not found")
			return
		}

		writeJSONError(w, http.StatusInternalServerError, "failed to load follow request")
		return
	}

	if status == "accepted" {
		if err := h.Follows.CreateFollower(request.RequesterID, currentUserID); err != nil {
			if !IsUniqueConstraintError(err) {
				writeJSONError(w, http.StatusInternalServerError, "failed to accept follow request")
				return
			}
		}
	}

	if err := h.Follows.UpdateFollowRequestStatus(requestID, status); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to update follow request")
		return
	}
	h.sendSocialUpdate(request.RequesterID, "follow_request_"+status, currentUserID)

	writeJSON(w, http.StatusOK, map[string]any{
		"message": "follow request " + status,
	})
}

func (h *Handler) sendSocialUpdate(toUserID int64, action string, actorID int64) {
	if h.Hub == nil {
		return
	}
	h.Hub.SendSocialUpdate(toUserID, socialUpdate{
		Action:  action,
		ActorID: actorID,
	})
}

func actorDisplayName(user users.User) string {
	if strings.TrimSpace(user.Nickname) != "" {
		return user.Nickname
	}
	name := strings.TrimSpace(user.FirstName + " " + user.LastName)
	if name != "" {
		return name
	}
	return user.Email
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
