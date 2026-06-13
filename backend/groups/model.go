package groups

type Group struct {
	ID          int64  `json:"id"`
	CreatorID   int64  `json:"creator_id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	CreatedAt   string `json:"created_at"`
	UpdatedAt   string `json:"updated_at"`
	MemberCount int    `json:"member_count"`
	IsMember    bool   `json:"is_member"`
	IsCreator   bool   `json:"is_creator"`
}

type GroupMember struct {
	GroupID     int64  `json:"group_id"`
	UserID      int64  `json:"user_id"`
	Role        string `json:"role"`
	JoinedAt    string `json:"joined_at"`
	Email       string `json:"email"`
	FirstName   string `json:"first_name"`
	LastName    string `json:"last_name"`
	Nickname    string `json:"nickname,omitempty"`
	AvatarURL   string `json:"avatar_url,omitempty"`
	IsPrivate   bool   `json:"is_private"`
	DisplayName string `json:"display_name"`
}

type GroupInvitation struct {
	ID            int64  `json:"id"`
	GroupID       int64  `json:"group_id"`
	GroupTitle    string `json:"group_title"`
	InviterID     int64  `json:"inviter_id"`
	InvitedUserID int64  `json:"invited_user_id"`
	Status        string `json:"status"`
	CreatedAt     string `json:"created_at"`
	RespondedAt   string `json:"responded_at,omitempty"`
	InviterName   string `json:"inviter_name"`
}

type GroupJoinRequest struct {
	ID            int64  `json:"id"`
	GroupID       int64  `json:"group_id"`
	GroupTitle    string `json:"group_title"`
	RequesterID   int64  `json:"requester_id"`
	Status        string `json:"status"`
	CreatedAt     string `json:"created_at"`
	RespondedAt   string `json:"responded_at,omitempty"`
	RequesterName string `json:"requester_name"`
}

type GroupEvent struct {
	ID              int64  `json:"id"`
	GroupID         int64  `json:"group_id"`
	CreatorID       int64  `json:"creator_id"`
	Title           string `json:"title"`
	Description     string `json:"description"`
	EventTime       string `json:"event_time"`
	CreatedAt       string `json:"created_at"`
	UpdatedAt       string `json:"updated_at"`
	CreatorName     string `json:"creator_name"`
	MyResponse      string `json:"my_response,omitempty"`
	GoingCount      int    `json:"going_count"`
	NotGoingCount   int    `json:"not_going_count"`
	VotingExpiresAt string `json:"voting_expires_at,omitempty"`
	VotingIsOpen    bool   `json:"voting_is_open"`
}

type EventResponse struct {
	EventID     int64  `json:"event_id"`
	UserID      int64  `json:"user_id"`
	Response    string `json:"response"`
	RespondedAt string `json:"responded_at"`
}

type CreateGroupRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
}

type InviteRequest struct {
	InvitedUserID int64 `json:"invited_user_id"`
}

type CreateEventRequest struct {
	Title                 string `json:"title"`
	Description           string `json:"description"`
	EventTime             string `json:"event_time"`
	VotingDurationSeconds int    `json:"voting_duration_seconds"`
}

type EventResponseRequest struct {
	Response string `json:"response"`
}
