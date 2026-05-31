package posts

type Post struct {
	ID              int64   `json:"id"`
	UserID          int64   `json:"user_id"`
	AuthorName      string  `json:"author_name,omitempty"`
	AuthorAvatarURL string  `json:"author_avatar_url,omitempty"`
	Content         string  `json:"content"`
	ImageURL        *string `json:"image_url,omitempty"`
	Privacy         string  `json:"privacy"`
	AllowedUserIDs  []int64 `json:"allowed_user_ids,omitempty"`
	CreatedAt       string  `json:"created_at"`
	UpdatedAt       string  `json:"updated_at"`
}

type CreatePostRequest struct {
	Content        string  `json:"content"`
	ImageURL       *string `json:"image_url,omitempty"`
	Privacy        string  `json:"privacy"`
	AllowedUserIDs []int64 `json:"allowed_user_ids,omitempty"`
}
