package groups

import (
	"database/sql"
	"errors"
	"fmt"
	"time"
)

const sqliteTimeLayout = "2006-01-02 15:04:05"

type Repository struct {
	DB *sql.DB
}

func NewRepository(database *sql.DB) *Repository {
	return &Repository{DB: database}
}

func (r *Repository) CreateGroup(creatorID int64, title, description string) (Group, error) {
	tx, err := r.DB.Begin()
	if err != nil {
		return Group{}, fmt.Errorf("begin create group: %w", err)
	}
	defer tx.Rollback()

	result, err := tx.Exec(`
		INSERT INTO groups (creator_id, title, description)
		VALUES (?, ?, ?)
	`, creatorID, title, description)
	if err != nil {
		return Group{}, fmt.Errorf("create group: %w", err)
	}

	groupID, err := result.LastInsertId()
	if err != nil {
		return Group{}, fmt.Errorf("get group id: %w", err)
	}

	if _, err := tx.Exec(`
		INSERT INTO group_members (group_id, user_id, role)
		VALUES (?, ?, 'creator')
	`, groupID, creatorID); err != nil {
		return Group{}, fmt.Errorf("add creator membership: %w", err)
	}

	if err := tx.Commit(); err != nil {
		return Group{}, fmt.Errorf("commit create group: %w", err)
	}

	return r.GetGroup(creatorID, groupID)
}

func (r *Repository) ListGroups(viewerID int64) ([]Group, error) {
	rows, err := r.DB.Query(`
		SELECT
			g.id,
			g.creator_id,
			g.title,
			g.description,
			g.created_at,
			g.updated_at,
			COUNT(DISTINCT gm.user_id) AS member_count,
			EXISTS(
				SELECT 1
				FROM group_members viewer_membership
				WHERE viewer_membership.group_id = g.id AND viewer_membership.user_id = ?
			) AS is_member
		FROM groups g
		LEFT JOIN group_members gm ON gm.group_id = g.id
		GROUP BY g.id
		ORDER BY g.created_at DESC
	`, viewerID)
	if err != nil {
		return nil, fmt.Errorf("list groups: %w", err)
	}
	defer rows.Close()

	return scanGroups(rows, viewerID)
}

func (r *Repository) ListMyGroups(userID int64) ([]Group, error) {
	rows, err := r.DB.Query(`
		SELECT
			g.id,
			g.creator_id,
			g.title,
			g.description,
			g.created_at,
			g.updated_at,
			COUNT(DISTINCT gm.user_id) AS member_count,
			1 AS is_member
		FROM groups g
		JOIN group_members own_membership ON own_membership.group_id = g.id AND own_membership.user_id = ?
		LEFT JOIN group_members gm ON gm.group_id = g.id
		GROUP BY g.id
		ORDER BY g.created_at DESC
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("list my groups: %w", err)
	}
	defer rows.Close()

	return scanGroups(rows, userID)
}

func (r *Repository) GetGroup(viewerID, groupID int64) (Group, error) {
	row := r.DB.QueryRow(`
		SELECT
			g.id,
			g.creator_id,
			g.title,
			g.description,
			g.created_at,
			g.updated_at,
			COUNT(DISTINCT gm.user_id) AS member_count,
			EXISTS(
				SELECT 1
				FROM group_members viewer_membership
				WHERE viewer_membership.group_id = g.id AND viewer_membership.user_id = ?
			) AS is_member
		FROM groups g
		LEFT JOIN group_members gm ON gm.group_id = g.id
		WHERE g.id = ?
		GROUP BY g.id
	`, viewerID, groupID)

	group, err := scanGroup(row, viewerID)
	if err != nil {
		return Group{}, fmt.Errorf("get group: %w", err)
	}

	return group, nil
}

func (r *Repository) ListMembers(groupID int64) ([]GroupMember, error) {
	rows, err := r.DB.Query(`
		SELECT
			gm.group_id,
			gm.user_id,
			gm.role,
			gm.joined_at,
			u.email,
			u.first_name,
			u.last_name,
			COALESCE(u.nickname, ''),
			COALESCE(u.avatar_url, ''),
			u.is_private
		FROM group_members gm
		JOIN users u ON u.id = gm.user_id
		WHERE gm.group_id = ?
		ORDER BY CASE gm.role WHEN 'creator' THEN 0 ELSE 1 END, gm.joined_at ASC
	`, groupID)
	if err != nil {
		return nil, fmt.Errorf("list members: %w", err)
	}
	defer rows.Close()

	members := make([]GroupMember, 0)
	for rows.Next() {
		var member GroupMember
		var isPrivate int
		if err := rows.Scan(
			&member.GroupID,
			&member.UserID,
			&member.Role,
			&member.JoinedAt,
			&member.Email,
			&member.FirstName,
			&member.LastName,
			&member.Nickname,
			&member.AvatarURL,
			&isPrivate,
		); err != nil {
			return nil, fmt.Errorf("scan member: %w", err)
		}
		member.IsPrivate = isPrivate == 1
		member.DisplayName = displayName(member.Nickname, member.FirstName, member.LastName, member.Email)
		members = append(members, member)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate members: %w", err)
	}

	return members, nil
}

func (r *Repository) CreateInvitation(groupID, inviterID, invitedUserID int64) error {
	_, err := r.DB.Exec(`
		INSERT INTO group_invitations (group_id, inviter_id, invited_user_id, status, responded_at)
		VALUES (?, ?, ?, 'pending', NULL)
		ON CONFLICT(group_id, invited_user_id)
		DO UPDATE SET
			inviter_id = excluded.inviter_id,
			status = 'pending',
			responded_at = NULL,
			created_at = CURRENT_TIMESTAMP
	`, groupID, inviterID, invitedUserID)
	if err != nil {
		return fmt.Errorf("create invitation: %w", err)
	}
	return nil
}

func (r *Repository) ListInvitations(userID int64) ([]GroupInvitation, error) {
	rows, err := r.DB.Query(`
		SELECT
			gi.id,
			gi.group_id,
			g.title,
			gi.inviter_id,
			gi.invited_user_id,
			gi.status,
			gi.created_at,
			COALESCE(gi.responded_at, ''),
			COALESCE(inviter.nickname, ''),
			inviter.first_name,
			inviter.last_name,
			inviter.email
		FROM group_invitations gi
		JOIN groups g ON g.id = gi.group_id
		JOIN users inviter ON inviter.id = gi.inviter_id
		WHERE gi.invited_user_id = ? AND gi.status = 'pending'
		ORDER BY gi.created_at DESC
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("list invitations: %w", err)
	}
	defer rows.Close()

	return scanInvitations(rows)
}

func (r *Repository) GetPendingInvitation(invitationID, invitedUserID int64) (GroupInvitation, error) {
	row := r.DB.QueryRow(`
		SELECT
			gi.id,
			gi.group_id,
			g.title,
			gi.inviter_id,
			gi.invited_user_id,
			gi.status,
			gi.created_at,
			COALESCE(gi.responded_at, ''),
			COALESCE(inviter.nickname, ''),
			inviter.first_name,
			inviter.last_name,
			inviter.email
		FROM group_invitations gi
		JOIN groups g ON g.id = gi.group_id
		JOIN users inviter ON inviter.id = gi.inviter_id
		WHERE gi.id = ? AND gi.invited_user_id = ? AND gi.status = 'pending'
	`, invitationID, invitedUserID)

	invitation, err := scanInvitation(row)
	if err != nil {
		return GroupInvitation{}, fmt.Errorf("get invitation: %w", err)
	}
	return invitation, nil
}

func (r *Repository) UpdateInvitationStatus(invitationID int64, status string) error {
	_, err := r.DB.Exec(`
		UPDATE group_invitations
		SET status = ?, responded_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, status, invitationID)
	if err != nil {
		return fmt.Errorf("update invitation status: %w", err)
	}
	return nil
}

func (r *Repository) CreateJoinRequest(groupID, requesterID int64) error {
	_, err := r.DB.Exec(`
		INSERT INTO group_join_requests (group_id, requester_id, status, responded_at)
		VALUES (?, ?, 'pending', NULL)
		ON CONFLICT(group_id, requester_id)
		DO UPDATE SET
			status = 'pending',
			responded_at = NULL,
			created_at = CURRENT_TIMESTAMP
	`, groupID, requesterID)
	if err != nil {
		return fmt.Errorf("create join request: %w", err)
	}
	return nil
}

func (r *Repository) ListJoinRequestsForCreator(creatorID int64) ([]GroupJoinRequest, error) {
	rows, err := r.DB.Query(`
		SELECT
			gjr.id,
			gjr.group_id,
			g.title,
			gjr.requester_id,
			gjr.status,
			gjr.created_at,
			COALESCE(gjr.responded_at, ''),
			COALESCE(requester.nickname, ''),
			requester.first_name,
			requester.last_name,
			requester.email
		FROM group_join_requests gjr
		JOIN groups g ON g.id = gjr.group_id
		JOIN users requester ON requester.id = gjr.requester_id
		WHERE g.creator_id = ? AND gjr.status = 'pending'
		ORDER BY gjr.created_at DESC
	`, creatorID)
	if err != nil {
		return nil, fmt.Errorf("list join requests: %w", err)
	}
	defer rows.Close()

	return scanJoinRequests(rows)
}

func (r *Repository) GetPendingJoinRequest(joinRequestID, creatorID int64) (GroupJoinRequest, error) {
	row := r.DB.QueryRow(`
		SELECT
			gjr.id,
			gjr.group_id,
			g.title,
			gjr.requester_id,
			gjr.status,
			gjr.created_at,
			COALESCE(gjr.responded_at, ''),
			COALESCE(requester.nickname, ''),
			requester.first_name,
			requester.last_name,
			requester.email
		FROM group_join_requests gjr
		JOIN groups g ON g.id = gjr.group_id
		JOIN users requester ON requester.id = gjr.requester_id
		WHERE gjr.id = ? AND g.creator_id = ? AND gjr.status = 'pending'
	`, joinRequestID, creatorID)

	joinRequest, err := scanJoinRequest(row)
	if err != nil {
		return GroupJoinRequest{}, fmt.Errorf("get join request: %w", err)
	}
	return joinRequest, nil
}

func (r *Repository) UpdateJoinRequestStatus(joinRequestID int64, status string) error {
	_, err := r.DB.Exec(`
		UPDATE group_join_requests
		SET status = ?, responded_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, status, joinRequestID)
	if err != nil {
		return fmt.Errorf("update join request status: %w", err)
	}
	return nil
}

func (r *Repository) AddMember(groupID, userID int64, role string) error {
	if role == "" {
		role = "member"
	}
	_, err := r.DB.Exec(`
		INSERT OR IGNORE INTO group_members (group_id, user_id, role)
		VALUES (?, ?, ?)
	`, groupID, userID, role)
	if err != nil {
		return fmt.Errorf("add group member: %w", err)
	}
	return nil
}

func (r *Repository) CreateEvent(groupID, creatorID int64, title, description string, eventTime, votingExpiresAt time.Time) (GroupEvent, error) {
	result, err := r.DB.Exec(`
		INSERT INTO group_events (group_id, creator_id, title, description, event_time, voting_expires_at)
		VALUES (?, ?, ?, ?, ?, ?)
	`, groupID, creatorID, title, description, eventTime.UTC().Format(sqliteTimeLayout), votingExpiresAt.UTC().Format(sqliteTimeLayout))
	if err != nil {
		return GroupEvent{}, fmt.Errorf("create group event: %w", err)
	}

	eventID, err := result.LastInsertId()
	if err != nil {
		return GroupEvent{}, fmt.Errorf("get event id: %w", err)
	}

	return r.GetEvent(eventID, creatorID)
}

func (r *Repository) ListEvents(groupID, viewerID int64) ([]GroupEvent, error) {
	rows, err := r.DB.Query(`
		SELECT
			ge.id,
			ge.group_id,
			ge.creator_id,
			ge.title,
			ge.description,
			ge.event_time,
			ge.created_at,
			ge.updated_at,
			COALESCE(ge.voting_expires_at, ''),
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(er.response, ''),
			(
				SELECT COUNT(*)
				FROM event_responses responses
				WHERE responses.event_id = ge.id AND responses.response = 'going'
			),
			(
				SELECT COUNT(*)
				FROM event_responses responses
				WHERE responses.event_id = ge.id AND responses.response = 'not_going'
			)
		FROM group_events ge
		JOIN users u ON u.id = ge.creator_id
		LEFT JOIN event_responses er ON er.event_id = ge.id AND er.user_id = ?
		WHERE ge.group_id = ?
		ORDER BY ge.event_time ASC
	`, viewerID, groupID)
	if err != nil {
		return nil, fmt.Errorf("list events: %w", err)
	}
	defer rows.Close()

	return scanEvents(rows)
}

func (r *Repository) GetEvent(eventID, viewerID int64) (GroupEvent, error) {
	row := r.DB.QueryRow(`
		SELECT
			ge.id,
			ge.group_id,
			ge.creator_id,
			ge.title,
			ge.description,
			ge.event_time,
			ge.created_at,
			ge.updated_at,
			COALESCE(ge.voting_expires_at, ''),
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(er.response, ''),
			(
				SELECT COUNT(*)
				FROM event_responses responses
				WHERE responses.event_id = ge.id AND responses.response = 'going'
			),
			(
				SELECT COUNT(*)
				FROM event_responses responses
				WHERE responses.event_id = ge.id AND responses.response = 'not_going'
			)
		FROM group_events ge
		JOIN users u ON u.id = ge.creator_id
		LEFT JOIN event_responses er ON er.event_id = ge.id AND er.user_id = ?
		WHERE ge.id = ?
	`, viewerID, eventID)

	event, err := scanEvent(row)
	if err != nil {
		return GroupEvent{}, fmt.Errorf("get event: %w", err)
	}
	return event, nil
}

func (r *Repository) SetEventResponse(eventID, userID int64, response string) (GroupEvent, bool, error) {
	var existingResponse string
	err := r.DB.QueryRow(`
		SELECT COALESCE(response, '')
		FROM event_responses
		WHERE event_id = ? AND user_id = ?
	`, eventID, userID).Scan(&existingResponse)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return GroupEvent{}, false, fmt.Errorf("get event response: %w", err)
	}

	cleared := existingResponse == response
	if cleared {
		if _, err := r.DB.Exec(`
			DELETE FROM event_responses
			WHERE event_id = ? AND user_id = ?
		`, eventID, userID); err != nil {
			return GroupEvent{}, false, fmt.Errorf("clear event response: %w", err)
		}
		event, err := r.GetEvent(eventID, userID)
		return event, true, err
	}

	_, err = r.DB.Exec(`
		INSERT INTO event_responses (event_id, user_id, response, responded_at)
		VALUES (?, ?, ?, CURRENT_TIMESTAMP)
		ON CONFLICT(event_id, user_id)
		DO UPDATE SET
			response = excluded.response,
			responded_at = CURRENT_TIMESTAMP
	`, eventID, userID, response)
	if err != nil {
		return GroupEvent{}, false, fmt.Errorf("set event response: %w", err)
	}
	event, err := r.GetEvent(eventID, userID)
	return event, false, err
}

func (r *Repository) IsMember(groupID, userID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`
		SELECT EXISTS(
			SELECT 1
			FROM group_members
			WHERE group_id = ? AND user_id = ?
		)
	`, groupID, userID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check group membership: %w", err)
	}
	return exists == 1, nil
}

func (r *Repository) IsCreator(groupID, userID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`
		SELECT EXISTS(
			SELECT 1
			FROM groups
			WHERE id = ? AND creator_id = ?
		)
	`, groupID, userID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check group creator: %w", err)
	}
	return exists == 1, nil
}

func (r *Repository) HasPendingInvitation(groupID, invitedUserID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`
		SELECT EXISTS(
			SELECT 1
			FROM group_invitations
			WHERE group_id = ? AND invited_user_id = ? AND status = 'pending'
		)
	`, groupID, invitedUserID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check pending invitation: %w", err)
	}
	return exists == 1, nil
}

func (r *Repository) HasPendingJoinRequest(groupID, requesterID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`
		SELECT EXISTS(
			SELECT 1
			FROM group_join_requests
			WHERE group_id = ? AND requester_id = ? AND status = 'pending'
		)
	`, groupID, requesterID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check pending join request: %w", err)
	}
	return exists == 1, nil
}

func (r *Repository) GroupExists(groupID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`SELECT EXISTS(SELECT 1 FROM groups WHERE id = ?)`, groupID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check group exists: %w", err)
	}
	return exists == 1, nil
}

func (r *Repository) GetEventGroupID(eventID int64) (int64, error) {
	var groupID int64
	err := r.DB.QueryRow(`SELECT group_id FROM group_events WHERE id = ?`, eventID).Scan(&groupID)
	if err != nil {
		return 0, fmt.Errorf("get event group: %w", err)
	}
	return groupID, nil
}

func scanGroups(rows *sql.Rows, viewerID int64) ([]Group, error) {
	groups := make([]Group, 0)
	for rows.Next() {
		group, err := scanGroup(rows, viewerID)
		if err != nil {
			return nil, err
		}
		groups = append(groups, group)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return groups, nil
}

type groupScanner interface {
	Scan(dest ...any) error
}

func scanGroup(s groupScanner, viewerID int64) (Group, error) {
	var group Group
	var isMember int
	if err := s.Scan(
		&group.ID,
		&group.CreatorID,
		&group.Title,
		&group.Description,
		&group.CreatedAt,
		&group.UpdatedAt,
		&group.MemberCount,
		&isMember,
	); err != nil {
		return Group{}, err
	}
	group.IsMember = isMember == 1
	group.IsCreator = group.CreatorID == viewerID
	return group, nil
}

func scanInvitations(rows *sql.Rows) ([]GroupInvitation, error) {
	items := make([]GroupInvitation, 0)
	for rows.Next() {
		invitation, err := scanInvitation(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, invitation)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func scanInvitation(s groupScanner) (GroupInvitation, error) {
	var invitation GroupInvitation
	var nickname, firstName, lastName, email string
	if err := s.Scan(
		&invitation.ID,
		&invitation.GroupID,
		&invitation.GroupTitle,
		&invitation.InviterID,
		&invitation.InvitedUserID,
		&invitation.Status,
		&invitation.CreatedAt,
		&invitation.RespondedAt,
		&nickname,
		&firstName,
		&lastName,
		&email,
	); err != nil {
		return GroupInvitation{}, err
	}
	invitation.InviterName = displayName(nickname, firstName, lastName, email)
	return invitation, nil
}

func scanJoinRequests(rows *sql.Rows) ([]GroupJoinRequest, error) {
	items := make([]GroupJoinRequest, 0)
	for rows.Next() {
		request, err := scanJoinRequest(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, request)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func scanJoinRequest(s groupScanner) (GroupJoinRequest, error) {
	var request GroupJoinRequest
	var nickname, firstName, lastName, email string
	if err := s.Scan(
		&request.ID,
		&request.GroupID,
		&request.GroupTitle,
		&request.RequesterID,
		&request.Status,
		&request.CreatedAt,
		&request.RespondedAt,
		&nickname,
		&firstName,
		&lastName,
		&email,
	); err != nil {
		return GroupJoinRequest{}, err
	}
	request.RequesterName = displayName(nickname, firstName, lastName, email)
	return request, nil
}

func scanEvents(rows *sql.Rows) ([]GroupEvent, error) {
	items := make([]GroupEvent, 0)
	for rows.Next() {
		event, err := scanEvent(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, event)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func scanEvent(s groupScanner) (GroupEvent, error) {
	var event GroupEvent
	var nickname, firstName, lastName, email string
	if err := s.Scan(
		&event.ID,
		&event.GroupID,
		&event.CreatorID,
		&event.Title,
		&event.Description,
		&event.EventTime,
		&event.CreatedAt,
		&event.UpdatedAt,
		&event.VotingExpiresAt,
		&nickname,
		&firstName,
		&lastName,
		&email,
		&event.MyResponse,
		&event.GoingCount,
		&event.NotGoingCount,
	); err != nil {
		return GroupEvent{}, err
	}
	if parsed, err := time.Parse(sqliteTimeLayout, event.EventTime); err == nil {
		event.EventTime = parsed.Format(time.RFC3339)
	}
	event.VotingIsOpen = true
	if event.VotingExpiresAt != "" {
		if parsed, err := time.Parse(sqliteTimeLayout, event.VotingExpiresAt); err == nil {
			event.VotingExpiresAt = parsed.Format(time.RFC3339)
			event.VotingIsOpen = time.Now().UTC().Before(parsed)
		}
	}
	event.CreatorName = displayName(nickname, firstName, lastName, email)
	return event, nil
}

func displayName(nickname, firstName, lastName, email string) string {
	if nickname != "" {
		return nickname
	}
	name := firstName + " " + lastName
	if name != " " {
		return name
	}
	return email
}

func IsNotFound(err error) bool {
	return errors.Is(err, sql.ErrNoRows)
}

func (r *Repository) ListMemberIDs(groupID int64) ([]int64, error) {
	rows, err := r.DB.Query("SELECT user_id FROM group_members WHERE group_id = ?", groupID)
	if err != nil {
		return nil, fmt.Errorf("list group member ids: %w", err)
	}
	defer rows.Close()

	ids := make([]int64, 0)
	for rows.Next() {
		var userID int64
		if err := rows.Scan(&userID); err != nil {
			return nil, fmt.Errorf("scan group member id: %w", err)
		}
		ids = append(ids, userID)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate group member ids: %w", err)
	}
	return ids, nil
}
