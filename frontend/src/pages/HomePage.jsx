// Home feed: modal composer, timeline, people/connections rail.
import { useEffect } from "react";

import { Avatar } from "../components/common/Avatar";
import { PostForm } from "../components/posts/PostForm";
import { FeedList } from "../components/posts/PostCard";
import { FollowPanel } from "../components/profile/FollowPanel";
import { displayName } from "../utils/helpers.jsx";

export function HomePage({
  currentUser,
  postForm,
  feed,
  followTargetLogin,
  pendingRequests,
  myFollowing,
  allUsers,
  loading,
  onPostChange,
  onCreatePost,
  onDeletePost,
  onOpenPost,
  onFollowTargetChange,
  onFindProfile,
  onRequestDecision,
  onFollowUser,
  onOpenProfile,
  isComposerOpen,
  onCloseCreatePost,
}) {
  useEffect(() => {
    if (!isComposerOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onCloseCreatePost();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isComposerOpen, onCloseCreatePost]);

  async function handleModalSubmit(event) {
    const didCreate = await onCreatePost(event);
    if (didCreate) {
      onCloseCreatePost();
    }
  }

  return (
    <section className="social-layout home-layout">
      <section className="feed-column">
        <div className="feed-header">
          <div>
            <h2>Feed</h2>
          </div>
        </div>
        <FeedList
          posts={feed}
          currentUser={currentUser}
          onDeletePost={onDeletePost}
          loading={loading}
          onOpenPost={onOpenPost}
        />
      </section>

      <aside className="right-rail">
        <FollowPanel
          currentUser={currentUser}
          followTargetLogin={followTargetLogin}
          pendingRequests={pendingRequests}
          myFollowing={myFollowing}
          allUsers={allUsers}
          loading={loading}
          onFollowTargetChange={onFollowTargetChange}
          onFindProfile={onFindProfile}
          onRequestDecision={onRequestDecision}
          onFollowUser={onFollowUser}
          onOpenProfile={onOpenProfile}
        />
      </aside>

      {isComposerOpen ? (
        <PostComposerModal
          user={currentUser}
          form={postForm}
          loading={loading}
          onChange={onPostChange}
          onSubmit={handleModalSubmit}
          onClose={onCloseCreatePost}
        />
      ) : null}
    </section>
  );
}

function PostComposerModal({ user, form, loading, onChange, onSubmit, onClose }) {
  return (
    <div className="post-modal-backdrop" onMouseDown={onClose} role="presentation">
      <section
        className="post-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="post-modal-header">
          <h2 id="post-modal-title">Create Post</h2>
          <button className="post-modal-close" type="button" onClick={onClose} aria-label="Close create post modal">
            X
          </button>
        </header>

        <div className="post-modal-user">
          <Avatar user={user} />
          <strong>{displayName(user)}</strong>
        </div>

        <PostForm user={user} form={form} loading={loading} onChange={onChange} onSubmit={onSubmit} variant="modal" />

        <div className="post-modal-actions">
          <button className="ghost-button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary-button" type="submit" form="create-post-form" disabled={loading}>
            Post
          </button>
        </div>
      </section>
    </div>
  );
}
