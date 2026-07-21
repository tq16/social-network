// The current user's own profile: summary rail, details card, edit modal,
// and the user's posts.
import { useEffect, useState } from "react";

import { Avatar } from "../components/common/Avatar";
import { UploadField } from "../components/common/UploadField";
import { FeedList } from "../components/posts/PostCard";
import { FollowRequestSummary } from "../components/profile/FollowRequestSummary";
import { displayAboutMe, displayName, formatDateOfBirth, userLabel } from "../utils/helpers.jsx";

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
  onRequestDecision,
  onOpenProfile,
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [networkModal, setNetworkModal] = useState(null);
  const [networkSearch, setNetworkSearch] = useState("");
  const networkUsers = networkModal === "followers" ? myFollowers : myFollowing;
  const networkTitle = networkModal === "followers" ? "Followers" : "Following";
  const filteredNetworkUsers = networkUsers.filter((user) => {
    const value = networkSearch.trim().toLowerCase();
    if (!value) {
      return true;
    }
    return [user.nickname, user.first_name, user.last_name, user.email, userLabel(user)]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(value));
  });

  useEffect(() => {
    if (!networkModal) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setNetworkModal(null);
        setNetworkSearch("");
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [networkModal]);

  function openNetworkModal(type) {
    setNetworkModal(type);
    setNetworkSearch("");
  }

  function closeNetworkModal() {
    setNetworkModal(null);
    setNetworkSearch("");
  }

  function openUserProfile(userID) {
    closeNetworkModal();
    onOpenProfile(userID);
  }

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

            <p className="profile-hero-bio">{displayAboutMe(currentUser.about_me)}</p>

            <dl className="profile-social-counts">
              <div>
                <dt>Posts</dt>
                <dd>{myPosts.length}</dd>
              </div>
              <button type="button" onClick={() => openNetworkModal("followers")}>
                <dt>Followers</dt>
                <dd>{myFollowers.length}</dd>
              </button>
              <button type="button" onClick={() => openNetworkModal("following")}>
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
                <UploadField
                  name="avatar_file"
                  accept="image/jpeg,image/png,image/gif"
                  file={editProfileForm.avatar_file}
                  onChange={onEditProfileField}
                  title="Upload Profile Image"
                  disabled={loading}
                />
              </div>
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
              <dd>{formatDateOfBirth(currentUser.date_of_birth)}</dd>
            </div>
            <div>
              <dt>Visibility</dt>
              <dd>{myProfile?.is_private ? "Private" : "Public"}</dd>
            </div>
          </dl>
        </article>

        <article className="profile-info-card">
          <h3>Requests</h3>
          {pendingRequests.length === 0 ? (
            <p className="muted">No pending follow requests.</p>
          ) : (
            <div className="request-list">
              {pendingRequests.map((request) => (
                <div className="mini-request" key={request.id}>
                  <FollowRequestSummary request={request} />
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
      </aside>

      {networkModal ? (
        <NetworkModal
          title={networkTitle}
          users={filteredNetworkUsers}
          totalUsers={networkUsers.length}
          search={networkSearch}
          onSearchChange={setNetworkSearch}
          onClose={closeNetworkModal}
          onOpenProfile={openUserProfile}
        />
      ) : null}
    </section>
  );
}

function NetworkModal({ title, users, totalUsers, search, onSearchChange, onClose, onOpenProfile }) {
  const hasSearch = search.trim() !== "";
  const emptyMessage = totalUsers === 0 ? `No ${title.toLowerCase()} yet.` : `No matching ${title.toLowerCase()}.`;

  return (
    <div className="profile-network-backdrop" onMouseDown={onClose} role="presentation">
      <section
        className="profile-network-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-network-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="profile-network-header">
          <div>
            <p className="eyebrow">People</p>
            <h2 id="profile-network-title">{title}</h2>
          </div>
          <button className="ghost-button" type="button" onClick={onClose}>
            Close
          </button>
        </header>

        <label className="profile-network-search">
          <span>Search users</span>
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by username, name, or email"
            autoFocus
          />
        </label>

        <div className="profile-network-list">
          {users.length === 0 ? (
            <p className="muted profile-network-empty">{hasSearch ? emptyMessage : `No ${title.toLowerCase()} yet.`}</p>
          ) : (
            users.map((user) => (
              <div className="profile-network-user" key={user.id}>
                <Avatar user={user} className="small" />
                <span>
                  <strong>{networkUsername(user)}</strong>
                  {networkDisplayName(user) ? <small>{networkDisplayName(user)}</small> : null}
                </span>
                <button className="text-button" type="button" onClick={() => onOpenProfile(user.id)}>
                  View Profile
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function networkUsername(user) {
  if (user.nickname) {
    return `@${user.nickname}`;
  }
  return user.email || userLabel(user);
}

function networkDisplayName(user) {
  return `${user.first_name || ""} ${user.last_name || ""}`.trim();
}
