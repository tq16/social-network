package posts

import (
	"database/sql"
	"fmt"
	"strings"
)

type Repository struct {
	db *sql.DB
}

func NewRepository(db *sql.DB) *Repository {
	return &Repository{db: db}
}

func (r *Repository) Create(userID int64, req CreatePostRequest) (*Post, error) {
	privacy := req.Privacy
	if privacy == "" {
		privacy = "public"
	}

	tx, err := r.db.Begin()
	if err != nil {
		return nil, fmt.Errorf("begin create post: %w", err)
	}
	defer tx.Rollback()

	res, err := tx.Exec(`
		INSERT INTO posts (user_id, content, image_url, privacy)
		VALUES (?, ?, ?, ?)
	`, userID, req.Content, req.ImageURL, privacy)
	if err != nil {
		return nil, fmt.Errorf("create post: %w", err)
	}

	id, err := res.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get post id: %w", err)
	}

	if privacy == "private" {
		for _, allowedUserID := range req.AllowedUserIDs {
			if _, err := tx.Exec(`
				INSERT INTO post_allowed_users (post_id, allowed_user_id)
				VALUES (?, ?)
			`, id, allowedUserID); err != nil {
				return nil, fmt.Errorf("add post allowed user: %w", err)
			}
		}
	}

	if err := tx.Commit(); err != nil {
		return nil, fmt.Errorf("commit create post: %w", err)
	}

	return r.GetByID(id)
}

func (r *Repository) GetByID(id int64) (*Post, error) {
	post := &Post{}
	var nickname, firstName, lastName, email string
	err := r.db.QueryRow(`
		SELECT
			p.id,
			p.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(u.avatar_url, ''),
			p.content,
			p.image_url,
			p.privacy,
			p.created_at,
			p.updated_at
		FROM posts p
		JOIN users u ON u.id = p.user_id
		WHERE p.id = ?
	`, id).Scan(
		&post.ID,
		&post.UserID,
		&nickname,
		&firstName,
		&lastName,
		&email,
		&post.AuthorAvatarURL,
		&post.Content,
		&post.ImageURL,
		&post.Privacy,
		&post.CreatedAt,
		&post.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get post: %w", err)
	}
	if err := r.loadAllowedUserIDs(post); err != nil {
		return nil, err
	}
	post.AuthorName = displayName(nickname, firstName, lastName, email)
	return post, nil
}

func (r *Repository) GetFeed(viewerID int64, limit, offset int) ([]*Post, error) {
	rows, err := r.db.Query(`
		SELECT
			p.id,
			p.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(u.avatar_url, ''),
			p.content,
			p.image_url,
			p.privacy,
			p.created_at,
			p.updated_at
		FROM posts p
		JOIN users u ON u.id = p.user_id
		WHERE
			p.user_id = ?
			OR p.privacy = 'public'
			OR (
				p.privacy = 'followers'
				AND EXISTS (
					SELECT 1 FROM followers f
					WHERE f.follower_id = ? AND f.followed_id = p.user_id
				)
			)
			OR (
				p.privacy = 'private'
				AND EXISTS (
					SELECT 1 FROM post_allowed_users pau
					WHERE pau.post_id = p.id AND pau.allowed_user_id = ?
				)
			)
		ORDER BY p.created_at DESC, p.id DESC
		LIMIT ? OFFSET ?
	`, viewerID, viewerID, viewerID, limit, offset)
	if err != nil {
		return nil, fmt.Errorf("get feed: %w", err)
	}
	defer rows.Close()

	return r.scanPosts(rows)
}

func (r *Repository) GetByUserID(userID, viewerID int64, limit, offset int) ([]*Post, error) {
	rows, err := r.db.Query(`
		SELECT
			p.id,
			p.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(u.avatar_url, ''),
			p.content,
			p.image_url,
			p.privacy,
			p.created_at,
			p.updated_at
		FROM posts p
		JOIN users u ON u.id = p.user_id
		WHERE p.user_id = ?
			AND (
				p.user_id = ?
				OR p.privacy = 'public'
				OR (
					p.privacy = 'followers'
					AND EXISTS (
						SELECT 1 FROM followers f
						WHERE f.follower_id = ? AND f.followed_id = p.user_id
					)
				)
				OR (
					p.privacy = 'private'
					AND EXISTS (
						SELECT 1 FROM post_allowed_users pau
						WHERE pau.post_id = p.id AND pau.allowed_user_id = ?
					)
				)
			)
		ORDER BY p.created_at DESC, p.id DESC
		LIMIT ? OFFSET ?
	`, userID, viewerID, viewerID, viewerID, limit, offset)
	if err != nil {
		return nil, fmt.Errorf("get user posts: %w", err)
	}
	defer rows.Close()

	return r.scanPosts(rows)
}

func (r *Repository) Delete(postID, userID int64) error {
	res, err := r.db.Exec(`DELETE FROM posts WHERE id = ? AND user_id = ?`, postID, userID)
	if err != nil {
		return fmt.Errorf("delete post: %w", err)
	}
	rows, _ := res.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("post not found or not owner")
	}
	return nil
}

func (r *Repository) CanViewPost(postID, viewerID int64) (bool, error) {
	var exists int
	err := r.db.QueryRow(`
		SELECT EXISTS (
			SELECT 1
			FROM posts p
			WHERE p.id = ?
				AND (
					p.user_id = ?
					OR p.privacy = 'public'
					OR (
						p.privacy = 'followers'
						AND EXISTS (
							SELECT 1 FROM followers f
							WHERE f.follower_id = ? AND f.followed_id = p.user_id
						)
					)
					OR (
						p.privacy = 'private'
						AND EXISTS (
							SELECT 1 FROM post_allowed_users pau
							WHERE pau.post_id = p.id AND pau.allowed_user_id = ?
						)
					)
				)
		)
	`, postID, viewerID, viewerID, viewerID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check post visibility: %w", err)
	}

	return exists == 1, nil
}

func (r *Repository) ValidateAllowedFollowers(ownerID int64, allowedUserIDs []int64) error {
	if len(allowedUserIDs) == 0 {
		return fmt.Errorf("selected followers are required for private posts")
	}

	seen := make(map[int64]struct{}, len(allowedUserIDs))
	placeholders := make([]string, 0, len(allowedUserIDs))
	args := make([]any, 0, len(allowedUserIDs)+1)
	args = append(args, ownerID)

	for _, allowedUserID := range allowedUserIDs {
		if allowedUserID == ownerID {
			return fmt.Errorf("you cannot add yourself as a selected follower")
		}
		if _, ok := seen[allowedUserID]; ok {
			return fmt.Errorf("selected followers must be unique")
		}
		seen[allowedUserID] = struct{}{}
		placeholders = append(placeholders, "?")
		args = append(args, allowedUserID)
	}

	query := fmt.Sprintf(`
		SELECT COUNT(*)
		FROM followers
		WHERE followed_id = ?
			AND follower_id IN (%s)
	`, strings.Join(placeholders, ","))

	var count int
	if err := r.db.QueryRow(query, args...).Scan(&count); err != nil {
		return fmt.Errorf("validate selected followers: %w", err)
	}
	if count != len(allowedUserIDs) {
		return fmt.Errorf("all selected users must already follow you")
	}

	return nil
}

func (r *Repository) scanPosts(rows *sql.Rows) ([]*Post, error) {
	var posts []*Post
	for rows.Next() {
		post := &Post{}
		var nickname, firstName, lastName, email string
		if err := rows.Scan(
			&post.ID,
			&post.UserID,
			&nickname,
			&firstName,
			&lastName,
			&email,
			&post.AuthorAvatarURL,
			&post.Content,
			&post.ImageURL,
			&post.Privacy,
			&post.CreatedAt,
			&post.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan post: %w", err)
		}
		if err := r.loadAllowedUserIDs(post); err != nil {
			return nil, err
		}
		post.AuthorName = displayName(nickname, firstName, lastName, email)
		posts = append(posts, post)
	}
	if posts == nil {
		posts = []*Post{}
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return posts, nil
}

func (r *Repository) loadAllowedUserIDs(post *Post) error {
	rows, err := r.db.Query(`
		SELECT allowed_user_id
		FROM post_allowed_users
		WHERE post_id = ?
		ORDER BY allowed_user_id ASC
	`, post.ID)
	if err != nil {
		return fmt.Errorf("load allowed post users: %w", err)
	}
	defer rows.Close()

	post.AllowedUserIDs = []int64{}
	for rows.Next() {
		var allowedUserID int64
		if err := rows.Scan(&allowedUserID); err != nil {
			return fmt.Errorf("scan allowed post user: %w", err)
		}
		post.AllowedUserIDs = append(post.AllowedUserIDs, allowedUserID)
	}

	return rows.Err()
}

func displayName(nickname, firstName, lastName, email string) string {
	if nickname != "" {
		return nickname
	}
	name := strings.TrimSpace(firstName + " " + lastName)
	if name != "" {
		return name
	}
	return email
}
