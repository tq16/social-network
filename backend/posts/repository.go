package posts

import (
	"database/sql"
	"fmt"
)

type Repository struct {
	db *sql.DB
}

func NewRepository(db *sql.DB) *Repository {
	return &Repository{db: db}
}

// Create inserts a new post and returns it with its generated ID.
func (r *Repository) Create(userID int64, req CreatePostRequest) (*Post, error) {
	privacy := req.Privacy
	if privacy == "" {
		privacy = "public"
	}

	res, err := r.db.Exec(`
		INSERT INTO posts (user_id, content, image_url, privacy)
		VALUES (?, ?, ?, ?)`,
		userID, req.Content, req.ImageURL, privacy,
	)
	if err != nil {
		return nil, fmt.Errorf("create post: %w", err)
	}

	id, err := res.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get post id: %w", err)
	}

	return r.GetByID(id)
}

// GetByID fetches a single post by its ID.
func (r *Repository) GetByID(id int64) (*Post, error) {
	post := &Post{}
	err := r.db.QueryRow(`
		SELECT id, user_id, content, image_url, privacy, created_at, updated_at
		FROM posts WHERE id = ?`, id,
	).Scan(
		&post.ID, &post.UserID, &post.Content, &post.ImageURL,
		&post.Privacy, &post.CreatedAt, &post.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get post: %w", err)
	}
	return post, nil
}

// GetFeed returns posts visible to viewerID ordered by newest first.
// Includes: own posts + public posts + followers-only posts from followed users.
func (r *Repository) GetFeed(viewerID int64, limit, offset int) ([]*Post, error) {
	rows, err := r.db.Query(`
		SELECT p.id, p.user_id, p.content, p.image_url, p.privacy, p.created_at, p.updated_at
		FROM posts p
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
		ORDER BY p.created_at DESC
		LIMIT ? OFFSET ?`,
		viewerID, viewerID, limit, offset,
	)
	if err != nil {
		return nil, fmt.Errorf("get feed: %w", err)
	}
	defer rows.Close()

	return scanPosts(rows)
}

// GetByUserID returns all posts by a specific user that viewerID is allowed to see.
func (r *Repository) GetByUserID(userID, viewerID int64, limit, offset int) ([]*Post, error) {
	rows, err := r.db.Query(`
		SELECT p.id, p.user_id, p.content, p.image_url, p.privacy, p.created_at, p.updated_at
		FROM posts p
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
			)
		ORDER BY p.created_at DESC
		LIMIT ? OFFSET ?`,
		userID, viewerID, viewerID, limit, offset,
	)
	if err != nil {
		return nil, fmt.Errorf("get user posts: %w", err)
	}
	defer rows.Close()

	return scanPosts(rows)
}

// Delete removes a post — only the owner can delete.
func (r *Repository) Delete(postID, userID int64) error {
	res, err := r.db.Exec(
		`DELETE FROM posts WHERE id = ? AND user_id = ?`, postID, userID,
	)
	if err != nil {
		return fmt.Errorf("delete post: %w", err)
	}
	rows, _ := res.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("post not found or not owner")
	}
	return nil
}

// scanPosts is a helper to scan multiple post rows.
func scanPosts(rows *sql.Rows) ([]*Post, error) {
	var posts []*Post
	for rows.Next() {
		p := &Post{}
		err := rows.Scan(
			&p.ID, &p.UserID, &p.Content, &p.ImageURL,
			&p.Privacy, &p.CreatedAt, &p.UpdatedAt,
		)
		if err != nil {
			return nil, fmt.Errorf("scan post: %w", err)
		}
		posts = append(posts, p)
	}
	if posts == nil {
		posts = []*Post{} // return empty slice, not nil
	}
	return posts, rows.Err()
}
