// Followers / Following list for a given user.
import { Avatar } from "../components/common/Avatar";
import { BackButton } from "../components/common/BackButton";
import { userLabel } from "../utils/helpers.jsx";

export function ProfileListPage({
  currentUser,
  title,
  users,
  loading,
  onBack,
  onOpenProfile,
  canManageSelectedFollowers = false,
  onToggleSelectedFollower,
}) {
  return (
    <section className="center-layout profile-list-page">
      <BackButton onClick={onBack}>Back to profile</BackButton>
      <article className="side-card">
        <div className="feed-header">
          <div>
            <p className="eyebrow">People</p>
            <h2>{title}</h2>
          </div>
        </div>
        <div className="profile-list">
          {loading ? <p className="muted">Loading...</p> : null}
          {!loading && users.length === 0 ? <p className="muted">No users yet.</p> : null}
          {users.map((user) => {
            const profileStatus = Number(user.id) === Number(currentUser.id)
              ? "You"
              : user.is_private
                ? "Private profile"
                : "Public profile";

            if (!canManageSelectedFollowers) {
              return (
                <button className="profile-list-item" type="button" key={user.id} onClick={() => onOpenProfile(user.id)}>
                  <Avatar user={user} className="small" />
                  <span>
                    <strong>{userLabel(user)}</strong>
                    <small>{profileStatus}</small>
                  </span>
                </button>
              );
            }

            return (
              <div className="profile-list-item profile-list-item-managed" key={user.id}>
                <Avatar user={user} className="small" />
                <span>
                  <strong>{userLabel(user)}</strong>
                  <small>{user.isSelectedFollower ? "Close Friends" : profileStatus}</small>
                </span>
                <span className="profile-list-actions">
                  <button className="text-button" type="button" onClick={() => onOpenProfile(user.id)}>
                    View
                  </button>
                  <button className="ghost-button" type="button" onClick={() => onToggleSelectedFollower?.(user)} disabled={loading}>
                    {user.isSelectedFollower ? "Remove from Close Friends" : "Add to Close Friends"}
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      </article>
    </section>
  );
}
