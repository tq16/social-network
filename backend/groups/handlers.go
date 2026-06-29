package groups

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"social-network/backend/auth"
	"social-network/backend/notifications"
	"social-network/backend/users"
	ws "social-network/backend/websocket"
)

type Handler struct {
	Groups        *Repository
	Users         *users.Repository
	Notifications *notifications.Repository
	Hub           *ws.Hub
}

func NewHandler(groupRepo *Repository, userRepo *users.Repository, notificationRepo *notifications.Repository, hub *ws.Hub) *Handler {
	return &Handler{Groups: groupRepo, Users: userRepo, Notifications: notificationRepo, Hub: hub}
}

func (h *Handler) ListGroups(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groups, err := h.Groups.ListGroups(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load groups")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"groups": groups})
}

func (h *Handler) ListMyGroups(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groups, err := h.Groups.ListMyGroups(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load my groups")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"groups": groups})
}

func (h *Handler) CreateGroup(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	var req CreateGroupRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	req.Title = strings.TrimSpace(req.Title)
	req.Description = strings.TrimSpace(req.Description)
	if req.Title == "" {
		writeJSONError(w, http.StatusBadRequest, "title is required")
		return
	}

	group, err := h.Groups.CreateGroup(userID, req.Title, req.Description)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to create group")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"message": "group created",
		"group":   group,
	})
}

func (h *Handler) GetGroup(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	group, err := h.Groups.GetGroup(userID, groupID)
	if err != nil {
		if IsNotFound(err) {
			writeJSONError(w, http.StatusNotFound, "group not found")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to load group")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"group": group})
}

func (h *Handler) ListMembers(w http.ResponseWriter, r *http.Request) {
	groupID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	members, err := h.Groups.ListMembers(groupID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load group members")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"members": members})
}

func (h *Handler) InviteUser(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	isMember, err := h.Groups.IsMember(groupID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check membership")
		return
	}
	if !isMember {
		writeJSONError(w, http.StatusForbidden, "only group members can invite users")
		return
	}

	var req InviteRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	if req.InvitedUserID == 0 || req.InvitedUserID == userID {
		writeJSONError(w, http.StatusBadRequest, "invalid invited user")
		return
	}

	if _, err := h.Users.GetByID(req.InvitedUserID); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			writeJSONError(w, http.StatusNotFound, "target user not found")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to load invited user")
		return
	}

	alreadyMember, err := h.Groups.IsMember(groupID, req.InvitedUserID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check target membership")
		return
	}
	if alreadyMember {
		writeJSONError(w, http.StatusConflict, "user is already a group member")
		return
	}

	if err := h.Groups.CreateInvitation(groupID, userID, req.InvitedUserID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to send invitation")
		return
	}

	if h.Notifications != nil {
		group, err := h.Groups.GetGroup(userID, groupID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load group")
			return
		}
		inviter, err := h.Users.GetByID(userID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load inviter")
			return
		}
		actorID := inviter.ID
		notification, err := h.Notifications.CreateWithResult(notifications.CreateParams{
			RecipientID: req.InvitedUserID,
			ActorID:     &actorID,
			Type:        "group_invitation",
			Title:       "Group invitation",
			Message:     actorDisplayName(inviter) + " invited you to join " + group.Title + ".",
			EntityType:  "group",
			EntityID:    group.ID,
		})
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to create notification")
			return
		}
		h.sendNotification(notification)
	}

	writeJSON(w, http.StatusCreated, map[string]any{"message": "group invitation sent"})
}

func (h *Handler) ListInvitations(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	invitations, err := h.Groups.ListInvitations(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load invitations")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"invitations": invitations})
}

func (h *Handler) AcceptInvitation(w http.ResponseWriter, r *http.Request) {
	h.respondToInvitation(w, r, "accepted")
}

func (h *Handler) RejectInvitation(w http.ResponseWriter, r *http.Request) {
	h.respondToInvitation(w, r, "rejected")
}

func (h *Handler) CreateJoinRequest(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	exists, err := h.Groups.GroupExists(groupID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load group")
		return
	}
	if !exists {
		writeJSONError(w, http.StatusNotFound, "group not found")
		return
	}

	isMember, err := h.Groups.IsMember(groupID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check membership")
		return
	}
	if isMember {
		writeJSONError(w, http.StatusConflict, "you are already a group member")
		return
	}

	if err := h.Groups.CreateJoinRequest(groupID, userID); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to create join request")
		return
	}

	if h.Notifications != nil {
		group, err := h.Groups.GetGroup(userID, groupID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load group")
			return
		}
		requester, err := h.Users.GetByID(userID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load requester")
			return
		}
		actorID := requester.ID
		notification, err := h.Notifications.CreateWithResult(notifications.CreateParams{
			RecipientID: group.CreatorID,
			ActorID:     &actorID,
			Type:        "group_join_request",
			Title:       "Group join request",
			Message:     actorDisplayName(requester) + " requested to join " + group.Title + ".",
			EntityType:  "group",
			EntityID:    group.ID,
		})
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to create notification")
			return
		}
		h.sendNotification(notification)
	}

	writeJSON(w, http.StatusCreated, map[string]any{"message": "join request sent"})
}

func (h *Handler) ListJoinRequests(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	requests, err := h.Groups.ListJoinRequestsForCreator(userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load join requests")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"requests": requests})
}

func (h *Handler) AcceptJoinRequest(w http.ResponseWriter, r *http.Request) {
	h.respondToJoinRequest(w, r, "accepted")
}

func (h *Handler) RejectJoinRequest(w http.ResponseWriter, r *http.Request) {
	h.respondToJoinRequest(w, r, "rejected")
}

func (h *Handler) CreateEvent(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	isMember, err := h.Groups.IsMember(groupID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check membership")
		return
	}
	if !isMember {
		writeJSONError(w, http.StatusForbidden, "only group members can create events")
		return
	}

	var req CreateEventRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	req.Title = strings.TrimSpace(req.Title)
	req.Description = strings.TrimSpace(req.Description)
	if req.Title == "" {
		writeJSONError(w, http.StatusBadRequest, "title is required")
		return
	}

	eventTime, err := parseEventTime(req.EventTime)
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "event_time must use datetime-local or RFC3339 format")
		return
	}
	votingDuration, ok := allowedVotingDuration(req.VotingDurationSeconds)
	if !ok {
		writeJSONError(w, http.StatusBadRequest, "voting_duration_seconds must be one of the supported options")
		return
	}
	votingExpiresAt := time.Now().UTC().Add(votingDuration)

	event, err := h.Groups.CreateEvent(groupID, userID, req.Title, req.Description, eventTime, votingExpiresAt)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to create event")
		return
	}

	if h.Notifications != nil {
		group, err := h.Groups.GetGroup(userID, groupID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load group")
			return
		}
		creator, err := h.Users.GetByID(userID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load event creator")
			return
		}
		members, err := h.Groups.ListMembers(groupID)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to load group members")
			return
		}
		recipientIDs := make([]int64, 0, len(members))
		for _, member := range members {
			if member.UserID != userID {
				recipientIDs = append(recipientIDs, member.UserID)
			}
		}
		actorID := creator.ID
		createdNotifications, err := h.Notifications.CreateForManyWithResult(
			recipientIDs,
			&actorID,
			"group_event",
			"New group event",
			actorDisplayName(creator)+" created a new event in "+group.Title+": "+event.Title+".",
			"group_event",
			event.ID,
		)
		if err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to create notifications")
			return
		}
		for _, notification := range createdNotifications {
			h.sendNotification(notification)
		}
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"message": "group event created",
		"event":   event,
	})
}

func (h *Handler) ListEvents(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	groupID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid group id")
		return
	}

	isMember, err := h.Groups.IsMember(groupID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check membership")
		return
	}
	if !isMember {
		writeJSONError(w, http.StatusForbidden, "only group members can view events")
		return
	}

	events, err := h.Groups.ListEvents(groupID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load group events")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"events": events})
}

func (h *Handler) RespondToEvent(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	eventID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid event id")
		return
	}

	groupID, err := h.Groups.GetEventGroupID(eventID)
	if err != nil {
		if IsNotFound(err) {
			writeJSONError(w, http.StatusNotFound, "event not found")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to load event")
		return
	}

	isMember, err := h.Groups.IsMember(groupID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to check membership")
		return
	}
	if !isMember {
		writeJSONError(w, http.StatusForbidden, "only group members can respond to events")
		return
	}

	var req EventResponseRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid json body")
		return
	}

	req.Response = strings.TrimSpace(req.Response)
	if req.Response != "going" && req.Response != "not_going" {
		writeJSONError(w, http.StatusBadRequest, "response must be going or not_going")
		return
	}

	currentEvent, err := h.Groups.GetEvent(eventID, userID)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to load event")
		return
	}
	if !currentEvent.VotingIsOpen {
		writeJSONError(w, http.StatusBadRequest, "Voting is closed for this event.")
		return
	}

	event, cleared, err := h.Groups.SetEventResponse(eventID, userID, req.Response)
	if err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to save event response")
		return
	}

	message := "event response saved"
	if cleared {
		message = "event response cleared"
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"message": message,
		"event":   event,
		"cleared": cleared,
	})
}

func allowedVotingDuration(seconds int) (time.Duration, bool) {
	switch seconds {
	case 5, 1800, 3600, 21600, 43200, 86400:
		return time.Duration(seconds) * time.Second, true
	default:
		return 0, false
	}
}

func (h *Handler) respondToInvitation(w http.ResponseWriter, r *http.Request, status string) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	invitationID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid invitation id")
		return
	}

	invitation, err := h.Groups.GetPendingInvitation(invitationID, userID)
	if err != nil {
		if IsNotFound(err) {
			writeJSONError(w, http.StatusNotFound, "invitation not found")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to load invitation")
		return
	}

	if status == "accepted" {
		if err := h.Groups.AddMember(invitation.GroupID, userID, "member"); err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to accept invitation")
			return
		}
	}

	if err := h.Groups.UpdateInvitationStatus(invitationID, status); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to update invitation")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"message": "group invitation " + status})
}

func (h *Handler) respondToJoinRequest(w http.ResponseWriter, r *http.Request, status string) {
	userID, ok := auth.UserIDFromContext(r.Context())
	if !ok {
		writeJSONError(w, http.StatusUnauthorized, "authentication required")
		return
	}

	requestID, err := parseRouteID(r, "id")
	if err != nil {
		writeJSONError(w, http.StatusBadRequest, "invalid join request id")
		return
	}

	joinRequest, err := h.Groups.GetPendingJoinRequest(requestID, userID)
	if err != nil {
		if IsNotFound(err) {
			writeJSONError(w, http.StatusNotFound, "join request not found")
			return
		}
		writeJSONError(w, http.StatusInternalServerError, "failed to load join request")
		return
	}

	if status == "accepted" {
		if err := h.Groups.AddMember(joinRequest.GroupID, joinRequest.RequesterID, "member"); err != nil {
			writeJSONError(w, http.StatusInternalServerError, "failed to accept join request")
			return
		}
	}

	if err := h.Groups.UpdateJoinRequestStatus(requestID, status); err != nil {
		writeJSONError(w, http.StatusInternalServerError, "failed to update join request")
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{"message": "join request " + status})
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

func (h *Handler) sendNotification(notification notifications.Notification) {
	if h.Hub == nil {
		return
	}
	h.Hub.SendNotification(notification.RecipientID, notification)
}

func parseRouteID(r *http.Request, key string) (int64, error) {
	return strconv.ParseInt(r.PathValue(key), 10, 64)
}

func parseEventTime(raw string) (time.Time, error) {
	raw = strings.TrimSpace(raw)
	layouts := []string{
		time.RFC3339,
		"2006-01-02T15:04",
		"2006-01-02 15:04:05",
	}
	for _, layout := range layouts {
		if parsed, err := time.Parse(layout, raw); err == nil {
			return parsed, nil
		}
	}
	return time.Time{}, errors.New("invalid event time")
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeJSONError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
