import { useEffect, useRef, useCallback, useState } from "react";

// ─── Constants ────────────────────────────────────────────────────────────────
// These match the Type* constants in your Go hub.go exactly.
export const MSG_TYPES = {
  PRIVATE_MESSAGE: "private_message",
  GROUP_MESSAGE:   "group_message",
  NOTIFICATION:    "notification",
  SOCIAL_UPDATE:   "social_update",
  STATUS_UPDATE:   "status_update",
};

// Notification subtypes — match the Notif* constants in hub.go
export const NOTIF_TYPES = {
  FOLLOW_REQUEST:    "follow_request",
  GROUP_INVITE:      "group_invite",
  GROUP_JOIN_REQ:    "group_join_request",
  GROUP_EVENT:       "group_event",
};

function websocketURL() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

const RECONNECT_DELAY_MS = 3000; // wait 3s before reconnecting on drop
const MAX_RECONNECT_TRIES = 5;   // give up after 5 failed attempts

// ─── Hook ─────────────────────────────────────────────────────────────────────
/**
 * useWebSocket — connects to your Go WebSocket hub.
 *
 * Usage:
 *   const { sendMessage, onlineUsers, isConnected } = useWebSocket({
 *     onPrivateMessage: (msg) => console.log("chat:", msg),
 *     onNotification:   (msg) => console.log("notif:", msg),
 *     onStatusUpdate:   (msg) => console.log("status:", msg),
 *     onGroupMessage:   (msg) => console.log("group:", msg),
 *   });
 *
 * @param {object} handlers - optional callbacks for each message type
 */
export function useWebSocket({
  enabled = true,
  onPrivateMessage,
  onGroupMessage,
  onNotification,
  onSocialUpdate,
  onStatusUpdate,
} = {}) {
  const wsRef            = useRef(null);   // the WebSocket instance
  const reconnectCount   = useRef(0);      // how many times we've tried to reconnect
  const reconnectTimer   = useRef(null);   // setTimeout handle for reconnect
  const handlersRef      = useRef({});     // latest handlers (avoids stale closures)
  const connectRef       = useRef(null);   // latest connect callback for reconnect timers

  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set()); // Set of int64 userIDs

  // Keep handlers ref up to date so callbacks always see fresh state.
  useEffect(() => {
    handlersRef.current = {
      onPrivateMessage,
      onGroupMessage,
      onNotification,
      onSocialUpdate,
      onStatusUpdate,
    };
  }, [onPrivateMessage, onGroupMessage, onNotification, onSocialUpdate, onStatusUpdate]);

  // ── Message dispatcher ────────────────────────────────────────────────────
  const handleMessage = useCallback((msg) => {
    const h = handlersRef.current;

    switch (msg.type) {

      case MSG_TYPES.PRIVATE_MESSAGE:
        h.onPrivateMessage?.(msg);
        break;

      case MSG_TYPES.GROUP_MESSAGE:
        h.onGroupMessage?.(msg);
        break;

      case MSG_TYPES.NOTIFICATION:
        h.onNotification?.(msg);
        break;

      case MSG_TYPES.SOCIAL_UPDATE:
        h.onSocialUpdate?.(msg);
        break;

      case MSG_TYPES.STATUS_UPDATE:
        // Keep the onlineUsers Set in sync.
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          if (msg.payload === "online") {
            next.add(msg.from_id);   // from_id is int64 from Go
          } else {
            next.delete(msg.from_id);
          }
          return next;
        });
        h.onStatusUpdate?.(msg);
        break;

      default:
        console.warn("[ws] unknown message type:", msg.type);
    }
  }, []);

  // ── Connect ────────────────────────────────────────────────────────────────
  const connect = useCallback(() => {
    // Don't open a second connection if one is already open or connecting.
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
       wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    // The browser automatically sends the session_id cookie here —
    // same as every other request to localhost:8080.
    const ws = new WebSocket(websocketURL());
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("[ws] connected");
      setIsConnected(true);
      reconnectCount.current = 0; // reset on successful connect
    };

    ws.onclose = (event) => {
      console.log("[ws] disconnected", event.code, event.reason);
      setIsConnected(false);
      wsRef.current = null;

      // Auto-reconnect unless the server intentionally closed (code 1000)
      // or we've hit the retry limit.
      if (
        event.code !== 1000 &&
        reconnectCount.current < MAX_RECONNECT_TRIES
      ) {
        reconnectCount.current += 1;
        console.log(`[ws] reconnecting in ${RECONNECT_DELAY_MS}ms (attempt ${reconnectCount.current})`);
        reconnectTimer.current = setTimeout(() => {
          connectRef.current?.();
        }, RECONNECT_DELAY_MS);
      }
    };

    ws.onerror = (error) => {
      console.error("[ws] error:", error);
      // onclose fires right after onerror — reconnect logic lives there.
    };

    ws.onmessage = (event) => {
      // The Go backend may batch multiple JSON messages separated by \n
      // (see writePump in client.go). Split and handle each one.
      const lines = event.data.split("\n").filter(Boolean);

      for (const line of lines) {
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          console.warn("[ws] bad JSON:", line);
          continue;
        }

        handleMessage(msg);
      }
    };
  }, [handleMessage]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  // ── Send ──────────────────────────────────────────────────────────────────
  /**
   * sendMessage — sends a JSON message to the Go hub.
   *
   * Examples:
   *   // Private chat
   *   sendMessage({ type: "private_message", to_id: 2, payload: "hey!" })
   *
   *   // Group chat
   *   sendMessage({ type: "group_message", room_id: 5, payload: "hello group" })
   */
  const sendMessage = useCallback((msg) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      console.warn("[ws] cannot send — not connected");
      return false;
    }

    try {
      wsRef.current.send(JSON.stringify(msg));
      return true;
    } catch (e) {
      console.error("[ws] send error:", e);
      return false;
    }
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  /** Send a private message to one user by their int64 ID. */
  const sendPrivateMessage = useCallback((toUserID, text) => {
    return sendMessage({
      type:    MSG_TYPES.PRIVATE_MESSAGE,
      to_id:   toUserID,   // int64 — matches Go Message.ToID
      payload: text,
    });
  }, [sendMessage]);

  /** Send a message to a group room by its int64 ID. */
  const sendGroupMessage = useCallback((roomID, text) => {
    return sendMessage({
      type:    MSG_TYPES.GROUP_MESSAGE,
      room_id: roomID,     // int64 — matches Go Message.RoomID
      payload: text,
    });
  }, [sendMessage]);

  /** Returns true if a given userID (int64) is currently online. */
  const isUserOnline = useCallback((userID) => {
    return onlineUsers.has(userID);
  }, [onlineUsers]);

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!enabled) {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.close(1000, "websocket disabled");
      }
      return undefined;
    }

    connect();

    return () => {
      // Clean up on unmount — cancel any pending reconnect and close the socket.
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.close(1000, "component unmounted");
      }
    };
  }, [connect, enabled]);

  // ── Public API ────────────────────────────────────────────────────────────
  return {
    isConnected,          // boolean — true when socket is open
    onlineUsers,          // Set<int64> — IDs of all online users
    isUserOnline,         // (userID: int64) => boolean
    sendMessage,          // send any raw message object
    sendPrivateMessage,   // (toUserID, text) => void
    sendGroupMessage,     // (roomID, text) => void
  };
}
