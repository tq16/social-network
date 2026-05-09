package comments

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

func (r *Repository) Create(params CreateCommentParams) (*Comment, error) {
	result, err := r.db.Exec(`
		INSERT INTO comments (post_id, user_id, content, image_url)
		VALUES (?, ?, ?, ?)
	`, params.PostID, params.UserID, params.Content, params.ImageURL)
	if err != nil {
		return nil, fmt.Errorf("create comment: %w", err)
	}

	commentID, err := result.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get comment id: %w", err)
	}

	return r.GetByID(commentID)
}

func (r *Repository) GetByID(id int64) (*Comment, error) {
	comment := &Comment{}
	err := r.db.QueryRow(`
		SELECT id, post_id, user_id, content, image_url, created_at, updated_at
		FROM comments
		WHERE id = ?
	`, id).Scan(
		&comment.ID,
		&comment.PostID,
		&comment.UserID,
		&comment.Content,
		&comment.ImageURL,
		&comment.CreatedAt,
		&comment.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get comment by id: %w", err)
	}

	return comment, nil
}

func (r *Repository) ListByPostID(postID, viewerID int64) ([]*Comment, error) {
	canView, err := r.CanViewPost(postID, viewerID)
	if err != nil {
		return nil, err
	}
	if !canView {
		return []*Comment{}, nil
	}

	rows, err := r.db.Query(`
		SELECT id, post_id, user_id, content, image_url, created_at, updated_at
		FROM comments
		WHERE post_id = ?
		ORDER BY created_at ASC, id ASC
	`, postID)
	if err != nil {
		return nil, fmt.Errorf("list comments by post: %w", err)
	}
	defer rows.Close()

	return scanComments(rows)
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
							SELECT 1
							FROM followers f
							WHERE f.follower_id = ? AND f.followed_id = p.user_id
						)
					)
					OR (
						p.privacy = 'private'
						AND EXISTS (
							SELECT 1
							FROM post_allowed_users pau
							WHERE pau.post_id = p.id AND pau.allowed_user_id = ?
						)
					)
				)
		)
	`, postID, viewerID, viewerID, viewerID).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("check comment visibility: %w", err)
	}

	return exists == 1, nil
}

func scanComments(rows *sql.Rows) ([]*Comment, error) {
	var comments []*Comment

	for rows.Next() {
		comment := &Comment{}
		if err := rows.Scan(
			&comment.ID,
			&comment.PostID,
			&comment.UserID,
			&comment.Content,
			&comment.ImageURL,
			&comment.CreatedAt,
			&comment.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan comment: %w", err)
		}
		comments = append(comments, comment)
	}

	if comments == nil {
		comments = []*Comment{}
	}

	return comments, rows.Err()
}
