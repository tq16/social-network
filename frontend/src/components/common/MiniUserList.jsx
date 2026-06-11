// Compact list of users with an optional per-row action button.
import { Avatar } from "./Avatar";
import { userLabel } from "../../utils/helpers.jsx";

export function MiniUserList({ title, users, onSelectUser, actionLabel = "Open" }) {
  return (
    <div className="mini-list">
      {title ? <h4>{title}</h4> : null}
      {users.length === 0 ? (
        <p className="muted">No users yet.</p>
      ) : (
        users.map((user) => (
          <div className="mini-user" key={`${title}-${user.id}`}>
            <Avatar user={user} className="tiny" />
            <span>{userLabel(user)}</span>
            {onSelectUser ? (
              <button className="text-button" type="button" onClick={() => onSelectUser(user)}>
                {actionLabel}
              </button>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}
