// A single feed post (clickable) and the FeedList that renders a list of them.
// Extracted from the former FeedList component without behavior changes.
import { Avatar } from "../common/Avatar";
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

export function PostCard({
  post,
  currentUser,
  loading,
  onOpenPost,
  onDeletePost,
  showOwnerMenu = false,
  useDotMeta = false,
}) {
  const ownsPost = Number(post.user_id) === Number(currentUser.id);

  return (
    <article
      className="post-card clickable-post"
      role="button"
      tabIndex="0"
      onClick={() => onOpenPost?.(post.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenPost?.(post.id);
        }
      }}
    >
      <header className="post-header">
        <Avatar user={postAvatarUser(post, currentUser)} className="small" />
        <div>
          <strong>{postAuthorLabel(post, currentUser)}</strong>
          <p>
            {formatDate(post.created_at)}
            {useDotMeta ? " · " : " - "}
            {useDotMeta ? privacyLabel(post.privacy) : post.privacy || "Public post"}
          </p>
        </div>
        {showOwnerMenu && ownsPost ? (
          <button
            className="post-delete-button"
            type="button"
            aria-label="Delete post"
            title="Delete post"
            onClick={(event) => {
              event.stopPropagation();
              onDeletePost?.(post.id);
            }}
            disabled={loading}
          >
            Delete
          </button>
        ) : null}
      </header>
      <p className="post-content">{post.content}</p>
      {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
      <footer className="post-footer post-actions">
        <div className="button-row">
          <span className="muted">View discussion</span>
        </div>
      </footer>
    </article>
  );
}

export function FeedList({
  posts,
  currentUser,
  onDeletePost,
  loading,
  onOpenPost,
  showOwnerMenu = false,
  useDotMeta = false,
}) {
  if (!posts.length) {
    return (
      <article className="empty-feed">
        <h3>No posts yet.</h3>
      </article>
    );
  }

  return (
    <div className="feed-list">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUser={currentUser}
          loading={loading}
          onOpenPost={onOpenPost}
          onDeletePost={onDeletePost}
          showOwnerMenu={showOwnerMenu}
          useDotMeta={useDotMeta}
        />
      ))}
    </div>
  );
}
