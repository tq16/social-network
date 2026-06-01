package profiles

import (
	"database/sql"
	"fmt"
)

type Repository struct {
	DB *sql.DB
}

func NewRepository(database *sql.DB) *Repository {
	return &Repository{DB: database}
}

type profileScanner interface {
	Scan(dest ...any) error
}

func (r *Repository) GetProfile(viewerID, targetID int64) (Profile, error) {
	row := r.DB.QueryRow(`
		SELECT
			u.id,
			u.email,
			u.first_name,
			u.last_name,
			u.date_of_birth,
			u.nickname,
			u.about_me,
			u.avatar_url,
			u.is_private,
			COALESCE(u.last_seen, ''),
			(SELECT COUNT(*) FROM followers f WHERE f.followed_id = u.id) AS followers_count,
			(SELECT COUNT(*) FROM followers f WHERE f.follower_id = u.id) AS following_count,
			EXISTS(
				SELECT 1
				FROM followers f
				WHERE f.follower_id = ? AND f.followed_id = u.id
			) AS viewer_follows_target,
			EXISTS(
				SELECT 1
				FROM follow_requests fr
				WHERE fr.requester_id = ? AND fr.target_user_id = u.id AND fr.status = 'pending'
			) AS viewer_pending_request
		FROM users u
		WHERE u.id = ?
	`, viewerID, viewerID, targetID)

	profile, viewerFollows, viewerPending, err := scanProfileRow(row)
	if err != nil {
		return Profile{}, fmt.Errorf("get profile: %w", err)
	}

	profile.Relationship, profile.CanViewPrivate = resolveRelationshipAndAccess(
		viewerID,
		targetID,
		profile.IsPrivate,
		viewerFollows,
		viewerPending,
	)

	if !profile.CanViewPrivate {
		profile.Email = ""
		profile.DateOfBirth = ""
		profile.AboutMe = ""
		profile.LastSeen = ""
	}

	return profile, nil
}

func scanProfileRow(s profileScanner) (Profile, bool, bool, error) {
	var (
		p             Profile
		nickname      sql.NullString
		aboutMe       sql.NullString
		avatarURL     sql.NullString
		isPrivate     int
		viewerFollows bool
		viewerPending bool
	)

	if err := s.Scan(
		&p.ID,
		&p.Email,
		&p.FirstName,
		&p.LastName,
		&p.DateOfBirth,
		&nickname,
		&aboutMe,
		&avatarURL,
		&isPrivate,
		&p.LastSeen,
		&p.Followers,
		&p.Following,
		&viewerFollows,
		&viewerPending,
	); err != nil {
		return Profile{}, false, false, err
	}

	p.Nickname = nickname.String
	p.AboutMe = aboutMe.String
	p.AvatarURL = avatarURL.String
	p.IsPrivate = isPrivate == 1

	return p, viewerFollows, viewerPending, nil
}

func resolveRelationshipAndAccess(
	viewerID, targetID int64,
	targetIsPrivate bool,
	viewerFollows bool,
	viewerPending bool,
) (RelationshipState, bool) {
	if viewerID == targetID {
		return RelationshipSelf, true
	}
	if viewerFollows {
		return RelationshipFollowing, true
	}
	if viewerPending {
		if targetIsPrivate {
			return RelationshipRequested, false
		}
		return RelationshipNone, true
	}
	if targetIsPrivate {
		return RelationshipNone, false
	}
	return RelationshipNone, true
}

func (r *Repository) UpdateOwnProfile(userID int64, req UpdateProfileRequest) (Profile, error) {
	if req.IsPrivate == nil {
		_, err := r.DB.Exec(`
			UPDATE users
			SET
				first_name = ?,
				last_name = ?,
				nickname = NULLIF(TRIM(?), ''),
				about_me = NULLIF(TRIM(?), ''),
				avatar_url = NULLIF(TRIM(?), ''),
				updated_at = CURRENT_TIMESTAMP
			WHERE id = ?
		`,
			req.FirstName,
			req.LastName,
			req.Nickname,
			req.AboutMe,
			req.AvatarURL,
			userID,
		)
		if err != nil {
			return Profile{}, fmt.Errorf("update own profile: %w", err)
		}
	} else {
		isPrivate := 0
		if *req.IsPrivate {
			isPrivate = 1
		}

		_, err := r.DB.Exec(`
		UPDATE users
		SET
			first_name = ?,
			last_name = ?,
			nickname = NULLIF(TRIM(?), ''),
			about_me = NULLIF(TRIM(?), ''),
			avatar_url = NULLIF(TRIM(?), ''),
			is_private = ?,
			updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`,
			req.FirstName,
			req.LastName,
			req.Nickname,
			req.AboutMe,
			req.AvatarURL,
			isPrivate,
			userID,
		)
		if err != nil {
			return Profile{}, fmt.Errorf("update own profile: %w", err)
		}
	}

	profile, err := r.GetProfile(userID, userID)
	if err != nil {
		return Profile{}, fmt.Errorf("load updated profile: %w", err)
	}

	return profile, nil
}

func (r *Repository) SetPrivacy(userID int64, isPrivate bool) error {
	value := 0
	if isPrivate {
		value = 1
	}

	_, err := r.DB.Exec(`
		UPDATE users
		SET is_private = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?
	`, value, userID)
	if err != nil {
		return fmt.Errorf("set privacy: %w", err)
	}
	return nil
}

func (r *Repository) Follow(viewerID, targetID int64) (RelationshipState, error) {
	return RelationshipNone, nil
}

func (r *Repository) Unfollow(viewerID, targetID int64) error {
	return nil
}

func (r *Repository) GetFollowers(viewerID, targetID int64, limit, offset int) ([]Profile, error) {
	return []Profile{}, nil
}

func (r *Repository) GetFollowing(viewerID, targetID int64, limit, offset int) ([]Profile, error) {
	return []Profile{}, nil
}

func (r *Repository) IsFollowing(followerID, followedID int64) (bool, error) {
	return false, nil
}

func (r *Repository) HasPendingRequest(requesterID, targetID int64) (bool, error) {
	return false, nil
}
