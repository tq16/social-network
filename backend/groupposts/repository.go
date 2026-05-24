package groupposts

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

func (r *Repository) CreatePost(groupID, userID int64, content string, imageURL *string) (*GroupPost, error) {
	result, err := r.db.Exec(`
		INSERT INTO group_posts (group_id, user_id, content, image_url)
		VALUES (?, ?, ?, ?)
	`, groupID, userID, content, imageURL)
	if err != nil {
		return nil, fmt.Errorf("create group post: %w", err)
	}

	postID, err := result.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get group post id: %w", err)
	}

	return r.GetPostByID(postID)
}

func (r *Repository) GetPostByID(postID int64) (*GroupPost, error) {
	post := &GroupPost{}
	var nickname, firstName, lastName, email string

	err := r.db.QueryRow(`
		SELECT
			gp.id,
			gp.group_id,
			gp.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(gp.content, ''),
			gp.image_url,
			gp.created_at,
			gp.updated_at
		FROM group_posts gp
		JOIN users u ON u.id = gp.user_id
		WHERE gp.id = ?
	`, postID).Scan(
		&post.ID,
		&post.GroupID,
		&post.UserID,
		&nickname,
		&firstName,
		&lastName,
		&email,
		&post.Content,
		&post.ImageURL,
		&post.CreatedAt,
		&post.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get group post: %w", err)
	}

	post.AuthorName = displayName(nickname, firstName, lastName, email)
	return post, nil
}

func (r *Repository) ListPosts(groupID int64) ([]*GroupPost, error) {
	rows, err := r.db.Query(`
		SELECT
			gp.id,
			gp.group_id,
			gp.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(gp.content, ''),
			gp.image_url,
			gp.created_at,
			gp.updated_at
		FROM group_posts gp
		JOIN users u ON u.id = gp.user_id
		WHERE gp.group_id = ?
		ORDER BY gp.created_at DESC, gp.id DESC
	`, groupID)
	if err != nil {
		return nil, fmt.Errorf("list group posts: %w", err)
	}
	defer rows.Close()

	posts := make([]*GroupPost, 0)
	for rows.Next() {
		post := &GroupPost{}
		var nickname, firstName, lastName, email string
		if err := rows.Scan(
			&post.ID,
			&post.GroupID,
			&post.UserID,
			&nickname,
			&firstName,
			&lastName,
			&email,
			&post.Content,
			&post.ImageURL,
			&post.CreatedAt,
			&post.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan group post: %w", err)
		}
		post.AuthorName = displayName(nickname, firstName, lastName, email)
		posts = append(posts, post)
	}

	return posts, rows.Err()
}

func (r *Repository) DeletePost(postID, userID int64) error {
	result, err := r.db.Exec(`DELETE FROM group_posts WHERE id = ? AND user_id = ?`, postID, userID)
	if err != nil {
		return fmt.Errorf("delete group post: %w", err)
	}
	rows, _ := result.RowsAffected()
	if rows == 0 {
		return fmt.Errorf("group post not found or not owner")
	}
	return nil
}

func (r *Repository) GetGroupIDByPost(postID int64) (int64, error) {
	var groupID int64
	err := r.db.QueryRow(`SELECT group_id FROM group_posts WHERE id = ?`, postID).Scan(&groupID)
	if err != nil {
		return 0, fmt.Errorf("get group id by post: %w", err)
	}
	return groupID, nil
}

func (r *Repository) CreateComment(postID, userID int64, content string, imageURL *string) (*GroupPostComment, error) {
	result, err := r.db.Exec(`
		INSERT INTO group_post_comments (post_id, user_id, content, image_url)
		VALUES (?, ?, ?, ?)
	`, postID, userID, content, imageURL)
	if err != nil {
		return nil, fmt.Errorf("create group post comment: %w", err)
	}

	commentID, err := result.LastInsertId()
	if err != nil {
		return nil, fmt.Errorf("get group post comment id: %w", err)
	}

	return r.GetCommentByID(commentID)
}

func (r *Repository) GetCommentByID(commentID int64) (*GroupPostComment, error) {
	comment := &GroupPostComment{}
	var nickname, firstName, lastName, email string

	err := r.db.QueryRow(`
		SELECT
			gpc.id,
			gpc.post_id,
			gpc.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(gpc.content, ''),
			gpc.image_url,
			gpc.created_at,
			gpc.updated_at
		FROM group_post_comments gpc
		JOIN users u ON u.id = gpc.user_id
		WHERE gpc.id = ?
	`, commentID).Scan(
		&comment.ID,
		&comment.PostID,
		&comment.UserID,
		&nickname,
		&firstName,
		&lastName,
		&email,
		&comment.Content,
		&comment.ImageURL,
		&comment.CreatedAt,
		&comment.UpdatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get group post comment: %w", err)
	}

	comment.AuthorName = displayName(nickname, firstName, lastName, email)
	return comment, nil
}

func (r *Repository) ListComments(postID int64) ([]*GroupPostComment, error) {
	rows, err := r.db.Query(`
		SELECT
			gpc.id,
			gpc.post_id,
			gpc.user_id,
			COALESCE(u.nickname, ''),
			u.first_name,
			u.last_name,
			u.email,
			COALESCE(gpc.content, ''),
			gpc.image_url,
			gpc.created_at,
			gpc.updated_at
		FROM group_post_comments gpc
		JOIN users u ON u.id = gpc.user_id
		WHERE gpc.post_id = ?
		ORDER BY gpc.created_at ASC, gpc.id ASC
	`, postID)
	if err != nil {
		return nil, fmt.Errorf("list group post comments: %w", err)
	}
	defer rows.Close()

	comments := make([]*GroupPostComment, 0)
	for rows.Next() {
		comment := &GroupPostComment{}
		var nickname, firstName, lastName, email string
		if err := rows.Scan(
			&comment.ID,
			&comment.PostID,
			&comment.UserID,
			&nickname,
			&firstName,
			&lastName,
			&email,
			&comment.Content,
			&comment.ImageURL,
			&comment.CreatedAt,
			&comment.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan group post comment: %w", err)
		}
		comment.AuthorName = displayName(nickname, firstName, lastName, email)
		comments = append(comments, comment)
	}

	return comments, rows.Err()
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
