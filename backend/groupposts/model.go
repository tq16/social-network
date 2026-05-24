package groupposts

type GroupPost struct {
	ID         int64   `json:"id"`
	GroupID    int64   `json:"group_id"`
	UserID     int64   `json:"user_id"`
	AuthorName string  `json:"author_name"`
	Content    string  `json:"content"`
	ImageURL   *string `json:"image_url,omitempty"`
	CreatedAt  string  `json:"created_at"`
	UpdatedAt  string  `json:"updated_at"`
}

type GroupPostComment struct {
	ID         int64   `json:"id"`
	PostID     int64   `json:"post_id"`
	UserID     int64   `json:"user_id"`
	AuthorName string  `json:"author_name"`
	Content    string  `json:"content"`
	ImageURL   *string `json:"image_url,omitempty"`
	CreatedAt  string  `json:"created_at"`
	UpdatedAt  string  `json:"updated_at"`
}
