package websocket

import (
	"encoding/json"
	"log"
	"net/http"
	"net/url"
	"time"

	"github.com/gorilla/websocket"
)

const (
	pongWait       = 60 * time.Second    // close if no pong within this window
	pingPeriod     = (pongWait * 9) / 10 // send ping this often (~54s)
	maxMessageSize = 4096                // max bytes per incoming message
	sendBufferSize = 256                 // outbound messages buffered per client
)

// upgrader promotes a plain HTTP connection to WebSocket.
// CheckOrigin allows local dev origins and same-host backend/prod requests.
// Update the allowed origins list before going to production.
var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		origin := r.Header.Get("Origin")
		if origin == "" {
			return true
		}

		originURL, err := url.Parse(origin)
		if err != nil {
			log.Printf("[ws] rejected origin %q: %v", origin, err)
			return false
		}

		host := originURL.Hostname()
		if host == "localhost"{
			return true
		}

		log.Printf("[ws] rejected origin %q for host %q", origin, r.Host)
		return false
	},
}

// Client is one connected user's WebSocket session.
// UserID is int64 to match users.User.ID and sessions.Session.UserID.
type Client struct {
	UserID int64
	hub    *Hub
	conn   *websocket.Conn
	send   chan []byte // buffered outbound queue; writePump drains this
}

// ServeWS upgrades an HTTP request to WebSocket and registers the client.
// userID must come from your validated session — see WSHandler in handlers.go.
func ServeWS(hub *Hub, w http.ResponseWriter, r *http.Request, userID int64) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("[ws] upgrade failed for user %d: %v", userID, err)
		return
	}

	client := &Client{
		UserID: userID,
		hub:    hub,
		conn:   conn,
		send:   make(chan []byte, sendBufferSize),
	}

	hub.register <- client // tell the hub a new client is here

	go client.writePump() // one goroutine owns all writes
	client.readPump()     // this goroutine owns all reads (blocks until close)
}

// ─── Read pump ───────────────────────────────────────────────────────────────

// readPump reads every message the browser sends and forwards it to the hub.
// When the connection drops (browser closed, network lost), the defer
// unregisters the client and closes the connection cleanly.
func (c *Client) readPump() {
	defer func() {
		c.hub.unregister <- c
		c.conn.Close()
	}()

	c.conn.SetReadLimit(maxMessageSize)
	c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error {
		// Reset the deadline every time the browser pongs back.
		c.conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	for {
		_, raw, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err,
				websocket.CloseGoingAway,
				websocket.CloseAbnormalClosure,
			) {
				log.Printf("[ws] unexpected close user %d: %v", c.UserID, err)
			}
			break
		}

		var msg Message
		if err := json.Unmarshal(raw, &msg); err != nil {
			log.Printf("[ws] bad JSON from user %d: %v", c.UserID, err)
			continue // skip bad messages, keep connection alive
		}

		// Always override these server-side — never trust the client.
		msg.FromID = c.UserID
		msg.Timestamp = time.Now().UnixMilli()

		if msg.Type == "" {
			log.Printf("[ws] message with no type from user %d, dropping", c.UserID)
			continue
		}

		c.hub.broadcast <- &msg
	}
}

// ─── Write pump ──────────────────────────────────────────────────────────────

// writePump drains the send channel and writes messages to the WebSocket.
// It also sends periodic pings; if no pong comes back, readPump's deadline
// fires and closes the connection.
func (c *Client) writePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()

	for {
		select {

		case message, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))

			if !ok {
				// Hub closed the channel → send a WebSocket close frame.
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			w.Write(message)

			// Flush any messages that queued up while we were writing.
			// Batching them into one syscall improves throughput.
			for i, n := 0, len(c.send); i < n; i++ {
				w.Write([]byte("\n"))
				w.Write(<-c.send)
			}

			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return // connection is dead
			}
		}
	}
}
