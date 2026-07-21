package chat

type PrivateMessage struct {
	ID         int64  `json:"id"`
	SenderID   int64  `json:"sender_id"`
	ReceiverID int64  `json:"receiver_id"`
	Content    string `json:"content"`
	CreatedAt  string `json:"created_at"`
	ReadAt     string `json:"read_at,omitempty"`
}

type PrivateConversation struct {
	ID              int64  `json:"id"`
	Email           string `json:"email"`
	FirstName       string `json:"first_name"`
	LastName        string `json:"last_name"`
	Nickname        string `json:"nickname,omitempty"`
	AvatarURL       string `json:"avatar_url,omitempty"`
	IsPrivate       bool   `json:"is_private"`
	LatestMessage   string `json:"latest_message"`
	LatestMessageAt string `json:"latest_message_at"`
}

type GroupMessage struct {
	ID         int64  `json:"id"`
	GroupID    int64  `json:"group_id"`
	SenderID   int64  `json:"sender_id"`
	SenderName string `json:"sender_name"`
	Content    string `json:"content"`
	CreatedAt  string `json:"created_at"`
}
