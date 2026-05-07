package follow

type FollowRequest struct {
	ID           int64  `json:"id"`
	RequesterID  int64  `json:"requester_id"`
	TargetUserID int64  `json:"target_user_id"`
	Status       string `json:"status"`
	CreatedAt    string `json:"created_at"`
	RespondedAt  string `json:"responded_at,omitempty"`
}

type FollowUser struct {
	ID         int64  `json:"id"`
	Email      string `json:"email"`
	FirstName  string `json:"first_name"`
	LastName   string `json:"last_name"`
	Nickname   string `json:"nickname,omitempty"`
	AvatarURL  string `json:"avatar_url,omitempty"`
	IsPrivate  bool   `json:"is_private"`
	FollowedAt string `json:"followed_at,omitempty"`
}
