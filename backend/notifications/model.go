package notifications

type Notification struct {
	ID          int64  `json:"id"`
	RecipientID int64  `json:"recipient_id"`
	ActorID     int64  `json:"actor_id,omitempty"`
	ActorName   string `json:"actor_name,omitempty"`
	Type        string `json:"type"`
	Title       string `json:"title"`
	Message     string `json:"message"`
	EntityType  string `json:"entity_type"`
	EntityID    int64  `json:"entity_id"`
	IsRead      bool   `json:"is_read"`
	CreatedAt   string `json:"created_at"`
	ReadAt      string `json:"read_at,omitempty"`
}

type CreateParams struct {
	RecipientID int64
	ActorID     *int64
	Type        string
	Title       string
	Message     string
	EntityType  string
	EntityID    int64
}
