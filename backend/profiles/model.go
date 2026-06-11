package profiles

type RelationshipState string

const (
	RelationshipSelf      RelationshipState = "self"
	RelationshipFollowing RelationshipState = "following"
	RelationshipRequested RelationshipState = "requested"
	RelationshipNone      RelationshipState = "none"
)

type Profile struct {
	ID             int64             `json:"id"`
	Email          string            `json:"email,omitempty"`
	FirstName      string            `json:"first_name"`
	LastName       string            `json:"last_name"`
	DateOfBirth    string            `json:"date_of_birth,omitempty"`
	Nickname       string            `json:"nickname,omitempty"`
	AboutMe        string            `json:"about_me,omitempty"`
	AvatarURL      string            `json:"avatar_url,omitempty"`
	IsPrivate      bool              `json:"is_private"`
	LastSeen       string            `json:"last_seen,omitempty"`
	Followers      int64             `json:"followers_count"`
	Following      int64             `json:"following_count"`
	Relationship   RelationshipState `json:"relationship"`
	CanViewPrivate bool              `json:"can_view_private"`
}

type UpdateProfileRequest struct {
	FirstName string `json:"first_name"`
	LastName  string `json:"last_name"`
	Nickname  string `json:"nickname"`
	AboutMe   string `json:"about_me"`
	AvatarURL string `json:"avatar_url"`
	IsPrivate *bool  `json:"is_private"`
}


