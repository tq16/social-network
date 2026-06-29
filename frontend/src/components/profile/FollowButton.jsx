// Follow / unfollow / "request sent" action row for a viewed profile.
// Encapsulates the relationship logic that used to live inline in the
// public profile page.
export function FollowButton({ currentUser, profile, loading, onFollow, onUnfollow }) {
  const isSelf = Number(profile.id) === Number(currentUser.id);
  const canFollow = !isSelf && profile.relationship === "none";
  const canUnfollow = !isSelf && profile.relationship === "following";
  const isRequested = !isSelf && profile.relationship === "requested";

  return (
    <div className="button-row">
      {canFollow ? (
        <button className="primary-button" type="button" onClick={() => onFollow(profile.id)} disabled={loading}>
          {profile.is_private ? "Send follow request" : "Follow"}
        </button>
      ) : null}
      {canUnfollow ? (
        <button className="ghost-button" type="button" onClick={() => onUnfollow(profile.id)} disabled={loading}>
          Unfollow
        </button>
      ) : null}
      {isRequested ? <span className="event-response">Request sent</span> : null}
    </div>
  );
}
