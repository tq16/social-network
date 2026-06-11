// The current user's own profile: summary rail, details card, edit modal,
// and the user's posts.
import { useState } from "react";

import { Avatar } from "../components/common/Avatar";
import { MiniUserList } from "../components/common/MiniUserList";
import { FeedList } from "../components/posts/PostCard";
import { displayName } from "../utils/helpers.jsx";

function profileHandle(user) {
  if (user.nickname) {
    return `@${user.nickname}`;
  }
  return user.email || "No handle";
}

export function ProfilePage({
  currentUser,
  myProfile,
  myPosts,
  myFollowers,
  myFollowing,
  pendingRequests,
  editProfileForm,
  loading,
  onEditProfileField,
  onUpdateProfile,
  onDeletePost,
  onOpenPost,
  onOpenFollowers,
  onOpenFollowing,
  onRequestDecision,
  onOpenProfile,
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  return (
    <section className="profile-page-layout">
      <main className="profile-main-column">
        <article className="profile-hero-card">
          <div className="profile-cover-banner" />
          <div className="profile-hero-body">
            <div className="profile-hero-top">
              <Avatar user={currentUser} className="profile-hero-avatar" />
              <button className="ghost-button profile-edit-button" type="button" onClick={() => setIsEditOpen(true)}>
                Edit Profile
              </button>
            </div>

            <div className="profile-identity">
              <h1>{displayName(currentUser)}</h1>
              <p>{profileHandle(currentUser)}</p>
              <span className="visibility-pill">{myProfile?.is_private ? "Private profile" : "Public profile"}</span>
            </div>

            <p className="profile-hero-bio">{currentUser.about_me || "No bio yet."}</p>

            <dl className="profile-social-counts">
              <div>
                <dt>Posts</dt>
                <dd>{myPosts.length}</dd>
              </div>
              <button type="button" onClick={() => onOpenFollowers(currentUser.id)}>
                <dt>Followers</dt>
                <dd>{myFollowers.length}</dd>
              </button>
              <button type="button" onClick={() => onOpenFollowing(currentUser.id)}>
                <dt>Following</dt>
                <dd>{myFollowing.length}</dd>
              </button>
            </dl>
          </div>
        </article>

        {isEditOpen ? (
          <div className="edit-modal-backdrop" onClick={() => setIsEditOpen(false)}>
            <form
              className="edit-modal composer-card"
              onClick={(event) => event.stopPropagation()}
              onSubmit={async (event) => {
                await onUpdateProfile(event);
                setIsEditOpen(false);
              }}
            >
              <div className="feed-header">
                <h3>Edit Profile</h3>
                <button className="ghost-button" type="button" onClick={() => setIsEditOpen(false)}>
                  Close
                </button>
              </div>
              <div className="form-grid">
                <label>
                  First Name
                  <input
                    name="first_name"
                    value={editProfileForm.first_name}
                    onChange={onEditProfileField}
                    required
                  />
                </label>
                <label>
                  Last Name
                  <input
                    name="last_name"
                    value={editProfileForm.last_name}
                    onChange={onEditProfileField}
                    required
                  />
                </label>
                <label>
                  Nickname
                  <input
                    name="nickname"
                    value={editProfileForm.nickname}
                    onChange={onEditProfileField}
                  />
                </label>
                <label>
                  Profile photo
                  <input
                    name="avatar_file"
                    type="file"
                    accept="image/jpeg,image/png,image/gif"
                    onChange={onEditProfileField}
                  />
                </label>
              </div>
              {editProfileForm.avatar_file ? (
                <p className="inline-note">Selected: {editProfileForm.avatar_file.name}</p>
              ) : null}
              <label>
                About Me
                <textarea
                  name="about_me"
                  value={editProfileForm.about_me}
                  onChange={onEditProfileField}
                  rows="3"
                />
              </label>
              <label className="switch-row">
                <input
                  name="is_private"
                  type="checkbox"
                  checked={Boolean(editProfileForm.is_private)}
                  onChange={onEditProfileField}
                />
                <span>Private profile</span>
              </label>
              <button className="primary-button" type="submit" disabled={loading}>
                Save profile
              </button>
            </form>
          </div>
        ) : null}

        <article className="profile-posts-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Profile</p>
              <h2>My Posts</h2>
            </div>
          </div>
          <FeedList
            posts={myPosts}
            currentUser={currentUser}
            onDeletePost={onDeletePost}
            loading={loading}
            onOpenPost={onOpenPost}
            showOwnerMenu
            useDotMeta
          />
        </article>
      </main>

      <aside className="profile-info-column">
        <article className="profile-info-card">
          <h3>About</h3>
          <dl className="profile-info-list">
            <div>
              <dt>First Name</dt>
              <dd>{currentUser.first_name || "N/A"}</dd>
            </div>
            <div>
              <dt>Last Name</dt>
              <dd>{currentUser.last_name || "N/A"}</dd>
            </div>
            <div>
              <dt>Nickname</dt>
              <dd>{currentUser.nickname || "N/A"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{currentUser.email}</dd>
            </div>
            <div>
              <dt>Date Of Birth</dt>
              <dd>{currentUser.date_of_birth || "N/A"}</dd>
            </div>
            <div>
              <dt>Visibility</dt>
              <dd>{myProfile?.is_private ? "Private" : "Public"}</dd>
            </div>
          </dl>
        </article>

        <article className="profile-info-card">
          <h3>Stats</h3>
          <div className="profile-stat-grid">
            <span>
              <strong>{myPosts.length}</strong>
              Posts
            </span>
            <span>
              <strong>{myFollowers.length}</strong>
              Followers
            </span>
            <span>
              <strong>{myFollowing.length}</strong>
              Following
            </span>
          </div>
        </article>

        <article className="profile-info-card">
          <h3>Network</h3>
          <div className="stats-grid">
            <span>
              <strong>{myFollowers.length}</strong>
              Followers
            </span>
            <span>
              <strong>{myFollowing.length}</strong>
              Following
            </span>
          </div>
        </article>

        <article className="profile-info-card">
          <h3>Requests</h3>
          {pendingRequests.length === 0 ? (
            <p className="muted">No requests.</p>
          ) : (
            <div className="request-list">
              {pendingRequests.map((request) => (
                <div className="mini-request" key={request.id}>
                  <p>{request.requester_name || request.nickname || request.email || "Someone"} wants to follow you.</p>
                  <div className="button-row">
                    <button
                      className="primary-button"
                      type="button"
                      onClick={() => onRequestDecision(request.id, "accept")}
                      disabled={loading}
                    >
                      Accept
                    </button>
                    <button
                      className="ghost-button"
                      type="button"
                      onClick={() => onRequestDecision(request.id, "reject")}
                      disabled={loading}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="profile-info-card">
          <h3>Following</h3>
          <MiniUserList users={myFollowing} onSelectUser={(user) => onOpenProfile(user.id)} actionLabel="View" />
        </article>
      </aside>
    </section>
  );
}
