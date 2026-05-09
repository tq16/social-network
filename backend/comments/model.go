package comments

type Comment struct {
	ID        int64   `json:"id"`
	PostID    int64   `json:"post_id"`
	UserID    int64   `json:"user_id"`
	Content   string  `json:"content"`
	ImageURL  *string `json:"image_url,omitempty"`
	CreatedAt string  `json:"created_at"`
	UpdatedAt string  `json:"updated_at"`
}

type CreateCommentParams struct {
	PostID   int64
	UserID   int64
	Content  string
	ImageURL *string
}
