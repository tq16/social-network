package follow

import (
	"database/sql"
	"errors"
	"fmt"
)

type Repository struct {
	DB *sql.DB
}

func NewRepository(database *sql.DB) *Repository {
	return &Repository{DB: database}
}

func (r *Repository) IsFollowing(followerID, followedID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`
		SELECT EXISTS(
			SELECT 1
			FROM followers
			WHERE follower_id = ? AND followed_id = ?
		)
	`, followerID, followedID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check following: %w", err)
	}

	return exists == 1, nil
}

func (r *Repository) HasPendingRequest(requesterID, targetUserID int64) (bool, error) {
	var exists int
	err := r.DB.QueryRow(`
		SELECT EXISTS(
			SELECT 1
			FROM follow_requests
			WHERE requester_id = ? AND target_user_id = ? AND status = 'pending'
		)
	`, requesterID, targetUserID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check pending follow request: %w", err)
	}

	return exists == 1, nil
}

func (r *Repository) CreateFollower(followerID, followedID int64) error {
	_, err := r.DB.Exec(`
		INSERT INTO followers (follower_id, followed_id)
		VALUES (?, ?)
	`, followerID, followedID)
	if err != nil {
		return fmt.Errorf("create follower: %w", err)
	}

	return nil
}

func (r *Repository) DeleteFollower(followerID, followedID int64) error {
	_, err := r.DB.Exec(`
		DELETE FROM followers
		WHERE follower_id = ? AND followed_id = ?
	`, followerID, followedID)
	if err != nil {
		return fmt.Errorf("delete follower: %w", err)
	}

	return nil
}

func (r *Repository) CreateOrResetFollowRequest(requesterID, targetUserID int64) error {
	_, err := r.DB.Exec(`
		INSERT INTO follow_requests (requester_id, target_user_id, status, responded_at)
		VALUES (?, ?, 'pending', NULL)
		ON CONFLICT(requester_id, target_user_id)
		DO UPDATE SET
			status = 'pending',
			responded_at = NULL,
			created_at = CURRENT_TIMESTAMP
	`, requesterID, targetUserID)
	if err != nil {
		return fmt.Errorf("create follow request: %w", err)
	}

	return nil
}

func (r *Repository) GetPendingRequestByID(requestID, targetUserID int64) (FollowRequest, error) {
	row := r.DB.QueryRow(`
		SELECT id, requester_id, target_user_id, status, created_at, COALESCE(responded_at, '')
		FROM follow_requests
		WHERE id = ? AND target_user_id = ? AND status = 'pending'
	`, requestID, targetUserID)

	request, err := scanFollowRequest(row)
	if err != nil {
		return FollowRequest{}, fmt.Errorf("get pending follow request: %w", err)
	}

	return request, nil
}

func (r *Repository) UpdateFollowRequestStatus(requestID int64, status string) error {
	_, err := r.DB.Exec(`
		UPDATE follow_requests
		SET status = ?, responded_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, status, requestID)
	if err != nil {
		return fmt.Errorf("update follow request status: %w", err)
	}

	return nil
}

func (r *Repository) ListPendingRequests(targetUserID int64) ([]FollowRequest, error) {
	rows, err := r.DB.Query(`
		SELECT id, requester_id, target_user_id, status, created_at, COALESCE(responded_at, '')
		FROM follow_requests
		WHERE target_user_id = ? AND status = 'pending'
		ORDER BY created_at DESC
	`, targetUserID)
	if err != nil {
		return nil, fmt.Errorf("list pending follow requests: %w", err)
	}
	defer rows.Close()

	var requests []FollowRequest
	for rows.Next() {
		request, err := scanFollowRequest(rows)
		if err != nil {
			return nil, fmt.Errorf("scan pending follow request: %w", err)
		}
		requests = append(requests, request)
	}

	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate pending follow requests: %w", err)
	}

	return requests, nil
}

func (r *Repository) ListFollowers(userID int64) ([]FollowUser, error) {
	rows, err := r.DB.Query(`
		SELECT
			u.id,
			u.email,
			u.first_name,
			u.last_name,
			COALESCE(u.nickname, ''),
			COALESCE(u.avatar_url, ''),
			u.is_private,
			f.created_at
		FROM followers f
		JOIN users u ON u.id = f.follower_id
		WHERE f.followed_id = ?
		ORDER BY f.created_at DESC
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("list followers: %w", err)
	}
	defer rows.Close()

	return scanFollowUsers(rows)
}

func (r *Repository) ListFollowing(userID int64) ([]FollowUser, error) {
	rows, err := r.DB.Query(`
		SELECT
			u.id,
			u.email,
			u.first_name,
			u.last_name,
			COALESCE(u.nickname, ''),
			COALESCE(u.avatar_url, ''),
			u.is_private,
			f.created_at
		FROM followers f
		JOIN users u ON u.id = f.followed_id
		WHERE f.follower_id = ?
		ORDER BY f.created_at DESC
	`, userID)
	if err != nil {
		return nil, fmt.Errorf("list following: %w", err)
	}
	defer rows.Close()

	return scanFollowUsers(rows)
}

type followRequestScanner interface {
	Scan(dest ...any) error
}

func scanFollowRequest(s followRequestScanner) (FollowRequest, error) {
	var request FollowRequest
	if err := s.Scan(
		&request.ID,
		&request.RequesterID,
		&request.TargetUserID,
		&request.Status,
		&request.CreatedAt,
		&request.RespondedAt,
	); err != nil {
		return FollowRequest{}, err
	}

	return request, nil
}

func scanFollowUsers(rows *sql.Rows) ([]FollowUser, error) {
	var users []FollowUser

	for rows.Next() {
		var user FollowUser
		var isPrivate int

		if err := rows.Scan(
			&user.ID,
			&user.Email,
			&user.FirstName,
			&user.LastName,
			&user.Nickname,
			&user.AvatarURL,
			&isPrivate,
			&user.FollowedAt,
		); err != nil {
			return nil, err
		}

		user.IsPrivate = isPrivate == 1
		users = append(users, user)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return users, nil
}

func IsUniqueConstraintError(err error) bool {
	if err == nil {
		return false
	}

	message := err.Error()
	return containsFold(message, "unique") || containsFold(message, "constraint")
}

func containsFold(text, target string) bool {
	textRunes := []rune(text)
	targetRunes := []rune(target)
	targetLen := len(targetRunes)
	if targetLen == 0 {
		return true
	}

	for i := 0; i+targetLen <= len(textRunes); i++ {
		if equalFoldRunes(textRunes[i:i+targetLen], targetRunes) {
			return true
		}
	}

	return false
}

func equalFoldRunes(a, b []rune) bool {
	if len(a) != len(b) {
		return false
	}

	for i := range a {
		if toLowerASCII(a[i]) != toLowerASCII(b[i]) {
			return false
		}
	}

	return true
}

func toLowerASCII(r rune) rune {
	if r >= 'A' && r <= 'Z' {
		return r + ('a' - 'A')
	}
	return r
}

func IsNotFound(err error) bool {
	return errors.Is(err, sql.ErrNoRows)
}
