// The current user's own profile: summary rail, details card, edit modal,
// and the user's posts.
import { useState } from "react";

import { LeftRail } from "../components/layout/LeftRail";
import { PageHero } from "../components/common/PageHero";
import { FeedList } from "../components/posts/PostCard";
import { displayName } from "../utils/helpers";

export function ProfilePage({
  currentUser,
  myProfile,
  myPosts,
  myFollowers,
  myFollowing,
  editProfileForm,
  loading,
  onEditProfileField,
  onUpdateProfile,
  onDeletePost,
  onOpenPost,
  onOpenFollowers,
  onOpenFollowing,
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  return (
    <section className="social-layout">
      <LeftRail
        currentUser={currentUser}
        followersCount={myFollowers.length}
        followingCount={myFollowing.length}
        onOpenFollowers={() => onOpenFollowers(currentUser.id)}
        onOpenFollowing={() => onOpenFollowing(currentUser.id)}
      />

      <section className="feed-column">
        <PageHero
          eyebrow="Profile"
          title={displayName(currentUser)}
          subtitle={currentUser.about_me || "Your profile is the public face of your account across feed, follow flow, and groups."}
          stats={[
            { label: "Posts", value: myPosts.length },
            { label: "Followers", value: myFollowers.length },
            { label: "Following", value: myFollowing.length },
          ]}
        />
        <article className="side-card">
          <div className="feed-header">
            <h2>Profile details</h2>
            <button className="ghost-button" type="button" onClick={() => setIsEditOpen(true)}>
              Edit Profile
            </button>
          </div>
          <dl className="profile-meta profile-details">
            <div>
              <dt>First Name</dt>
              <dd>{currentUser.first_name}</dd>
            </div>
            <div>
              <dt>Last Name</dt>
              <dd>{currentUser.last_name}</dd>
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
              <dd>{currentUser.date_of_birth}</dd>
            </div>
            <div>
              <dt>About</dt>
              <dd>{currentUser.about_me || "No bio yet."}</dd>
            </div>
            <div>
              <dt>Visibility</dt>
              <dd>{myProfile?.is_private ? "Private" : "Public"}</dd>
            </div>
          </dl>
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
                <label>
                  Photo URL
                  <input
                    name="avatar_url"
                    value={editProfileForm.avatar_url}
                    onChange={onEditProfileField}
                    placeholder="https://..."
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

        <article className="side-card">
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
          />
        </article>
      </section>

      <aside className="right-rail">
        <div className="side-card">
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
        </div>
      </aside>
    </section>
  );
}
