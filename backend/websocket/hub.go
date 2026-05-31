package websocket

import (
	"encoding/json"
	"log"
)

const (
	TypePrivateMessage = "private_message"
	TypeGroupMessage   = "group_message"
	TypeNotification   = "notification"
	TypeSocialUpdate   = "social_update"
	TypeStatusUpdate   = "status_update"
)

type Message struct {
	Type      string          `json:"type"`
	FromID    int64           `json:"from_id,omitempty"`
	ToID      *int64          `json:"to_id,omitempty"`
	RoomID    *int64          `json:"room_id,omitempty"`
	Payload   json.RawMessage `json:"payload,omitempty"`
	Timestamp int64           `json:"timestamp,omitempty"`
}

type Hub struct {
	clients      map[int64]*Client
	broadcast    chan *Message
	register     chan *Client
	unregister   chan *Client
	GroupMembers func(groupID int64) ([]int64, error)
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
			h.broadcastStatus(client.UserID, "online")

		case client := <-h.unregister:
			if _, ok := h.clients[client.UserID]; ok {
				delete(h.clients, client.UserID)
				close(client.send)
				h.broadcastStatus(client.UserID, "offline")
			}

		case msg := <-h.broadcast:
			switch msg.Type {
			case TypePrivateMessage:
				if msg.ToID != nil {
					h.sendToUser(*msg.ToID, msg)
				}

			case TypeGroupMessage:
				if msg.RoomID == nil || h.GroupMembers == nil {
					continue
				}
				memberIDs, err := h.GroupMembers(*msg.RoomID)
				if err != nil {
					log.Printf("[hub] load group members: %v", err)
					continue
				}
				for _, memberID := range memberIDs {
					if memberID == msg.FromID {
						continue
					}
					h.sendToUser(memberID, msg)
				}

			case TypeNotification, TypeSocialUpdate:
				if msg.ToID != nil {
					h.sendToUser(*msg.ToID, msg)
				}

			default:
				log.Printf("[hub] unknown message type: %s", msg.Type)
			}
		}
	}
}

func (h *Hub) sendToUser(userID int64, msg *Message) {
	client, ok := h.clients[userID]
	if !ok {
		return
	}
	h.writeToClient(client, msg)
}

func (h *Hub) broadcastStatus(userID int64, status string) {
	payload, _ := json.Marshal(status)
	msg := &Message{
		Type:    TypeStatusUpdate,
		FromID:  userID,
		Payload: payload,
	}
	for _, client := range h.clients {
		h.writeToClient(client, msg)
	}
}

func (h *Hub) writeToClient(client *Client, msg *Message) {
	data, err := json.Marshal(msg)
	if err != nil {
		log.Printf("[hub] marshal error: %v", err)
		return
	}
	select {
	case client.send <- data:
	default:
		close(client.send)
		delete(h.clients, client.UserID)
	}
}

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

func (h *Hub) SendSocialUpdate(toUserID int64, payload any) {
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}
	h.broadcast <- &Message{
		Type:    TypeSocialUpdate,
		ToID:    &toUserID,
		Payload: data,
	}
}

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

func (h *Hub) SendGroupMessage(roomID, fromUserID int64, payload any) {
	data, err := json.Marshal(payload)
	if err != nil {
		return
	}
	h.broadcast <- &Message{
		Type:    TypeGroupMessage,
		FromID:  fromUserID,
		RoomID:  &roomID,
		Payload: data,
	}
}
