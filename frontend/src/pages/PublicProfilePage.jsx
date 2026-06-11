// Another user's profile, with privacy-aware details and follow actions.
import { Avatar } from "../components/common/Avatar";
import { FollowButton } from "../components/profile/FollowButton";
import { displayName } from "../utils/helpers.jsx";

export function PublicProfilePage({
  currentUser,
  profile,
  loading,
  onBack,
  onFollow,
  onUnfollow,
  onOpenFollowers,
  onOpenFollowing,
}) {
  if (!profile) {
    return (
      <section className="center-layout">
        <article className="empty-feed">
          <h3>Profile not found.</h3>
          <button className="ghost-button" type="button" onClick={onBack}>
            Back
          </button>
        </article>
      </section>
    );
  }

  const canOpenNetwork = Boolean(profile.can_view_private);

  return (
    <section className="center-layout public-profile-layout">
      <button className="text-button post-detail-back" type="button" onClick={onBack}>
        Back
      </button>
      <article className="profile-card public-profile-card">
        <div className="cover" />
        <div className="profile-body">
          <div className="profile-main">
            <Avatar user={profile} className="profile-avatar" />
            <div>
              <h2>{displayName(profile)}</h2>
              <span className="visibility-pill">{profile.is_private ? "Private profile" : "Public profile"}</span>
            </div>
          </div>

          {profile.can_view_private ? (
            <>
              <p className="profile-bio">{profile.about_me || "No bio yet."}</p>
              <dl className="profile-meta profile-details public-profile-details">
                <div>
                  <dt>First Name</dt>
                  <dd>{profile.first_name}</dd>
                </div>
                <div>
                  <dt>Last Name</dt>
                  <dd>{profile.last_name}</dd>
                </div>
                <div>
                  <dt>Nickname</dt>
                  <dd>{profile.nickname || "N/A"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Date Of Birth</dt>
                  <dd>{profile.date_of_birth}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="profile-bio">This profile is private.</p>
          )}

          <dl className="profile-meta">
            <button type="button" onClick={() => onOpenFollowers(profile.id)} disabled={!canOpenNetwork}>
              <dt>Followers</dt>
              <dd>{profile.followers_count ?? 0}</dd>
            </button>
            <button type="button" onClick={() => onOpenFollowing(profile.id)} disabled={!canOpenNetwork}>
              <dt>Following</dt>
              <dd>{profile.following_count ?? 0}</dd>
            </button>
          </dl>

          <FollowButton
            currentUser={currentUser}
            profile={profile}
            loading={loading}
            onFollow={onFollow}
            onUnfollow={onUnfollow}
          />
        </div>
      </article>
    </section>
  );
}
