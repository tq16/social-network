// A single chat message bubble, used for both private and group threads.
// `variant` is "incoming" | "outgoing" | undefined (plain, for group chat).
import { formatDate } from "../../utils/helpers.jsx";

export function MessageBubble({ name, content, createdAt, variant }) {
  const className = ["chat-message", variant].filter(Boolean).join(" ");
  return (
    <div className={className}>
      <strong>{name}</strong>
      <p>{content}</p>
      <span>{formatDate(createdAt)}</span>
    </div>
  );
}
