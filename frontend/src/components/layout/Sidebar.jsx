// Hidden, slide-in left navigation (Notion-style, ChatGPT-like motion).
// Off-screen by default; the parent opens it on hover via SidebarTrigger and
// closes it when the mouse leaves the panel.
import { Avatar } from "../common/Avatar";
import { BellIcon, HomeIcon, MessageIcon, UserIcon, UsersIcon } from "../icons";
import { displayName } from "../../utils/helpers.jsx";

const NAV_ITEMS = [
  { path: "/", label: "Home", Icon: HomeIcon },
  { path: "/profile", label: "Profile", Icon: UserIcon },
  { path: "/groups", label: "Groups", Icon: UsersIcon },
  { path: "/messages", label: "Messages", Icon: MessageIcon },
  { path: "/notifications", label: "Notifications", Icon: BellIcon },
];

export function Sidebar({
  currentUser,
  path,
  unreadNotifications,
  loading,
  open,
  onCreatePost,
  onNavigate,
  onLogout,
  onMouseEnter,
  onMouseLeave,
}) {
  return (
    <aside
      className={open ? "app-sidebar open" : "app-sidebar"}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      aria-hidden={!open}
    >
      <button className="sidebar-user" type="button" onClick={() => onNavigate("/profile")}>
        <Avatar user={currentUser} />
        <span className="sidebar-user-meta">
          <strong>{displayName(currentUser)}</strong>
          <span>{currentUser.email}</span>
        </span>
      </button>

      {onCreatePost ? (
        <button className="sidebar-create-post" type="button" onClick={onCreatePost} disabled={loading}>
          Create Post
        </button>
      ) : null}

      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ path: itemPath, label, Icon }) => (
          <button
            key={itemPath}
            type="button"
            className={path === itemPath ? "sidebar-link active" : "sidebar-link"}
            onClick={() => onNavigate(itemPath)}
          >
            <span className="sidebar-link-icon">
              <Icon />
            </span>
            <span className="sidebar-link-label">{label}</span>
            {itemPath === "/notifications" && unreadNotifications > 0 ? (
              <span className="sidebar-badge">{unreadNotifications}</span>
            ) : null}
          </button>
        ))}
      </nav>

      <button className="sidebar-logout" type="button" onClick={onLogout} disabled={loading}>
        Log out
      </button>
    </aside>
  );
}
