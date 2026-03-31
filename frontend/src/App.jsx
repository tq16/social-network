import { useState, useCallback } from "react";
import { useWebSocket, MSG_TYPES, NOTIF_TYPES } from "./hooks/useWebSocket";

// ─── Demo App ─────────────────────────────────────────────────────────────────
// This is a minimal test page so you can verify the WebSocket hook works.
// Replace this with your real UI once everything is confirmed working.

export default function App() {
  const [messages, setMessages]       = useState([]);
  const [notifications, setNotifs]    = useState([]);
  const [toUserID, setToUserID]       = useState("");
  const [text, setText]               = useState("");

  // ── Handlers — called by the hook when messages arrive ──────────────────
  const onPrivateMessage = useCallback((msg) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const onNotification = useCallback((msg) => {
    setNotifs((prev) => [...prev, msg]);
  }, []);

  const onStatusUpdate = useCallback((msg) => {
    console.log(`user ${msg.from_id} is now ${msg.payload}`);
  }, []);

  // ── Hook ──────────────────────────────────────────────────────────────────
  const { isConnected, isUserOnline, sendPrivateMessage, onlineUsers } =
    useWebSocket({ onPrivateMessage, onNotification, onStatusUpdate });

  // ── Send ──────────────────────────────────────────────────────────────────
  const handleSend = () => {
    if (!toUserID || !text) return;
    sendPrivateMessage(Number(toUserID), text);
    setText("");
  };

  // ── UI ────────────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 600, margin: "40px auto", padding: "0 20px" }}>

      {/* Connection status */}
      <div style={{
        display: "inline-block",
        padding: "4px 12px",
        borderRadius: 99,
        background: isConnected ? "#d1fae5" : "#fee2e2",
        color: isConnected ? "#065f46" : "#991b1b",
        fontSize: 13,
        marginBottom: 24,
      }}>
        {isConnected ? "WebSocket connected" : "WebSocket disconnected"}
      </div>

      {/* Online users */}
      <div style={{ marginBottom: 24 }}>
        <strong>Online users:</strong>{" "}
        {onlineUsers.size === 0
          ? "none"
          : [...onlineUsers].join(", ")}
      </div>

      {/* Send a private message */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 8 }}>Send private message</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            type="number"
            placeholder="to_id (user ID)"
            value={toUserID}
            onChange={(e) => setToUserID(e.target.value)}
            style={{ width: 140, padding: "6px 10px", borderRadius: 6, border: "1px solid #ccc" }}
          />
          <input
            type="text"
            placeholder="message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            style={{ flex: 1, padding: "6px 10px", borderRadius: 6, border: "1px solid #ccc" }}
          />
          <button
            onClick={handleSend}
            disabled={!isConnected}
            style={{
              padding: "6px 16px", borderRadius: 6,
              background: isConnected ? "#6366f1" : "#ccc",
              color: "#fff", border: "none", cursor: isConnected ? "pointer" : "default",
            }}
          >
            Send
          </button>
        </div>
      </div>

      {/* Received messages */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 8 }}>Received messages</h3>
        {messages.length === 0 ? (
          <p style={{ color: "#888", fontSize: 14 }}>No messages yet</p>
        ) : (
          messages.map((msg, i) => (
            <div key={i} style={{
              padding: "8px 12px", marginBottom: 6,
              background: "#f3f4f6", borderRadius: 6, fontSize: 14,
            }}>
              <strong>from {msg.from_id}:</strong> {msg.payload}
            </div>
          ))
        )}
      </div>

      {/* Notifications */}
      <div>
        <h3 style={{ marginBottom: 8 }}>Notifications</h3>
        {notifications.length === 0 ? (
          <p style={{ color: "#888", fontSize: 14 }}>No notifications yet</p>
        ) : (
          notifications.map((n, i) => (
            <div key={i} style={{
              padding: "8px 12px", marginBottom: 6,
              background: "#fef9c3", borderRadius: 6, fontSize: 14,
            }}>
              {n.payload} from user {n.from_id}
            </div>
          ))
        )}
      </div>
    </div>
  );
}