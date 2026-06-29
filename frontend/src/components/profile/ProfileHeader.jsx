// Compact profile summary card (avatar, cover, follower/following counts).
// This is the former ProfileCard component, used in the left rail and pages.
import { Avatar } from "../common/Avatar";
import { displayAboutMe, displayName } from "../../utils/helpers.jsx";

export function ProfileHeader({ user, followersCount = 0, followingCount = 0, onOpenFollowers, onOpenFollowing }) {
  return (
    <article className="profile-card">
      <div className="cover" />
      <div className="profile-body">
        <div className="profile-main">
          <Avatar user={user} className="profile-avatar" />
          <div>
            <h2>{displayName(user)}</h2>
            <span className="visibility-pill">{user.is_private ? "Private profile" : "Public profile"}</span>
          </div>
        </div>
        <p className="profile-bio">{displayAboutMe(user.about_me)}</p>
        <dl className="profile-meta">
          <button type="button" onClick={onOpenFollowers}>
            <dt>Followers</dt>
            <dd>{followersCount}</dd>
          </button>
          <button type="button" onClick={onOpenFollowing}>
            <dt>Following</dt>
            <dd>{followingCount}</dd>
          </button>
        </dl>
      </div>
    </article>
  );
}
