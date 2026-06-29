// Single post view with its comments.
import { useEffect } from "react";

import { Avatar } from "../components/common/Avatar";
import { BackButton } from "../components/common/BackButton";
import { CommentSection } from "../components/posts/CommentSection";
import { formatDate, postAuthorLabel, postAvatarUser } from "../utils/helpers.jsx";

function privacyLabel(value) {
  if (!value) {
    return "Public post";
  }
  if (value === "selected_followers") {
    return "Close Friends";
  }
  if (value === "followers") {
    return "Followers";
  }
  if (value === "private") {
    return "Selected followers";
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function PostDetailPage({
  post,
  postID,
  currentUser,
  loading,
  comments,
  draft,
  commentsLoading,
  onBack,
  onDeletePost,
  onDraftChange,
  onLoadComments,
  onSubmitComment,
}) {
  useEffect(() => {
    void onLoadComments(postID, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postID]);

  if (!post) {
    return (
      <section className="center-layout post-detail-layout">
        <BackButton onClick={onBack}>Back to feed</BackButton>
        <article className="empty-feed">
          <h3>No posts yet.</h3>
        </article>
      </section>
    );
  }

  return (
    <section className="center-layout post-detail-layout">
      <BackButton onClick={onBack}>Back to feed</BackButton>
      <article className="post-card post-detail-card">
        <header className="post-header">
          <Avatar user={postAvatarUser(post, currentUser)} className="small" />
          <div>
            <strong>{postAuthorLabel(post, currentUser)}</strong>
            <p>{formatDate(post.created_at)} - {privacyLabel(post.privacy)}</p>
          </div>
        </header>
        <p className="post-content">{post.content}</p>
        {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
        <footer className="post-footer post-actions">
          <span>{privacyLabel(post.privacy)}</span>
          {post.user_id === currentUser.id ? (
            <button
              className="text-button danger"
              type="button"
              onClick={() => onDeletePost(post.id)}
              disabled={loading}
            >
              Delete
            </button>
          ) : null}
        </footer>
        {commentsLoading ? <p className="muted">Loading...</p> : null}
        <CommentSection
          postID={post.id}
          comments={comments}
          currentUser={currentUser}
          draft={draft}
          loading={loading}
          onDraftChange={onDraftChange}
          onSubmit={onSubmitComment}
        />
      </article>
    </section>
  );
}
