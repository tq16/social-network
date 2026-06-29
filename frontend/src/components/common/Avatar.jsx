// Round/rounded avatar that falls back to user initials.
import { initials } from "../../utils/helpers.jsx";

export function Avatar({ user, className = "" }) {
  const classes = ["avatar", className].filter(Boolean).join(" ");
  return (
    <span className={classes}>
      {user?.avatar_url ? <img src={user.avatar_url} alt="" /> : initials(user)}
    </span>
  );
}
