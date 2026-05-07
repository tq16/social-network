package websocket

import (
	"encoding/json"
	"log"
)

// Message types — must match MSG_TYPES in useWebSocket.js
const (
	TypePrivateMessage = "private_message"
	TypeGroupMessage   = "group_message"
	TypeNotification   = "notification"
	TypeStatusUpdate   = "status_update"
)

// Message is the single envelope for all WebSocket traffic.
// Every field matches what useWebSocket.js sends and expects.
type Message struct {
	Type      string          `json:"type"`
	FromID    int64           `json:"from_id,omitempty"`
	ToID      *int64          `json:"to_id,omitempty"`
	RoomID    *int64          `json:"room_id,omitempty"`
	Payload   json.RawMessage `json:"payload,omitempty"`
	Timestamp int64           `json:"timestamp,omitempty"`
}

// Hub maintains all active clients and routes messages between them.
type Hub struct {
	clients    map[int64]*Client // userID → client
	broadcast  chan *Message
	register   chan *Client
	unregister chan *Client
}

func NewHub() *Hub {
	return &Hub{
		clients:    make(map[int64]*Client),
		broadcast:  make(chan *Message, 256),
		register:   make(chan *Client),
		unregister: make(chan *Client),
	}
}

func (h *Hub) Run() {
	for {
		select {

		case client := <-h.register:
			h.clients[client.UserID] = client
			// Notify everyone this user is now online
			h.broadcastStatus(client.UserID, "online")

		case client := <-h.unregister:
			if _, ok := h.clients[client.UserID]; ok {
				delete(h.clients, client.UserID)
				close(client.send)
				// Notify everyone this user went offline
				h.broadcastStatus(client.UserID, "offline")
			}

		case msg := <-h.broadcast:
			switch msg.Type {

			case TypePrivateMessage:
				// Route only to the target user
				if msg.ToID != nil {
					h.sendToUser(*msg.ToID, msg)
				}

			case TypeGroupMessage:
				// TODO: look up group members and send to each
				// For now, broadcast to everyone (replace later)
				h.sendToAll(msg)

			case TypeNotification:
				if msg.ToID != nil {
					h.sendToUser(*msg.ToID, msg)
				}

			default:
				log.Printf("[hub] unknown message type: %s", msg.Type)
			}
		}
	}
}

// sendToUser delivers a message to one specific connected user.
func (h *Hub) sendToUser(userID int64, msg *Message) {
	client, ok := h.clients[userID]
	if !ok {
		return // user is offline, drop it (persist to DB later)
	}
	h.writeToClient(client, msg)
}

// sendToAll broadcasts to every connected client (used for group messages).
func (h *Hub) sendToAll(msg *Message) {
	for _, client := range h.clients {
		h.writeToClient(client, msg)
	}
}

// broadcastStatus sends a status_update to all clients when someone joins/leaves.
func (h *Hub) broadcastStatus(userID int64, status string) {
	payload, _ := json.Marshal(status) // "online" or "offline"
	msg := &Message{
		Type:    TypeStatusUpdate,
		FromID:  userID,
		Payload: payload,
	}
	for _, client := range h.clients {
		h.writeToClient(client, msg)
	}
}

// writeToClient marshals and queues a message for one client.
func (h *Hub) writeToClient(client *Client, msg *Message) {
	data, err := json.Marshal(msg)
	if err != nil {
		log.Printf("[hub] marshal error: %v", err)
		return
	}
	select {
	case client.send <- data:
	default:
		// Client's buffer is full — disconnect it
		close(client.send)
		delete(h.clients, client.UserID)
	}
}

// SendNotification is a helper called from HTTP handlers (e.g. follow, like).
// Safe to call from any goroutine.
func (h *Hub) SendNotification(toUserID int64, payload any) {
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}
	h.broadcast <- &Message{
		Type:    TypeNotification,
		ToID:    &toUserID,
		Payload: data,
	}
}

// SendPrivateMessage delivers a persisted direct message to one connected user.
func (h *Hub) SendPrivateMessage(toUserID int64, payload any) {
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}
	h.broadcast <- &Message{
		Type:    TypePrivateMessage,
		ToID:    &toUserID,
		Payload: data,
	}
}
