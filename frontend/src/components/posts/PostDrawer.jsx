// Sliding popup/drawer for a single post. Opens over the current page (no
// navigation), shows the full post on the left and its comments on the right,
// and closes on the X button, backdrop click, or Escape.
//
// Reuses the same comment state/handlers as the rest of the app (passed in),
// so comments stay tied to the selected post.
import { useEffect, useState } from "react";

import { Avatar } from "../common/Avatar";
import { CommentForm, CommentList } from "./CommentSection";
import { formatDate, postAuthorLabel, postAvatarUser } from "../../utils/helpers.jsx";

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

export function PostDrawer({
  post,
  postID,
  currentUser,
  loading,
  comments,
  draft,
  commentsLoading,
  onClose,
  onDeletePost,
  onDraftChange,
  onLoadComments,
  onSubmitComment,
}) {
  const [show, setShow] = useState(false);

  // Trigger the slide-in transition on mount.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShow(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Load comments for this post when it opens.
  useEffect(() => {
    void onLoadComments(postID, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postID]);

  function handleClose() {
    setShow(false);
    window.setTimeout(onClose, 240);
  }

  // Close on Escape.
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") {
        handleClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!post) {
    return null;
  }

  return (
    <div className={show ? "drawer-backdrop open" : "drawer-backdrop"} onClick={handleClose}>
      <aside
        className={show ? "post-drawer open" : "post-drawer"}
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="drawer-close" type="button" onClick={handleClose} aria-label="Close">
          ✕
        </button>

        <div className="drawer-grid">
          <div className="drawer-main">
            <header className="drawer-post-header">
              <div className="post-header">
                <Avatar user={postAvatarUser(post, currentUser)} className="small" />
                <div>
                  <strong>{postAuthorLabel(post, currentUser)}</strong>
                  <p>{formatDate(post.created_at)} · {privacyLabel(post.privacy)}</p>
                </div>
              </div>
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
            </header>
            <p className="post-content">{post.content}</p>
            {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
            <section className="drawer-comment-form">
              <h3>Add comment</h3>
              <CommentForm
                postID={post.id}
                draft={draft}
                loading={loading}
                onDraftChange={onDraftChange}
                onSubmit={onSubmitComment}
              />
            </section>
          </div>

          <div className="drawer-comments">
            <h3 className="drawer-comments-title">Comments</h3>
            {commentsLoading ? <p className="muted">Loading...</p> : null}
            <CommentList comments={comments} currentUser={currentUser} />
          </div>
        </div>
      </aside>
    </div>
  );
}
