// A single feed post (clickable) and the FeedList that renders a list of them.
// Extracted from the former FeedList component without behavior changes.
import { Avatar } from "../common/Avatar";
import { formatDate, postAuthorLabel, postAvatarUser } from "../../utils/helpers";

export function PostCard({ post, currentUser, loading, onOpenPost, onDeletePost }) {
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
          <p>{formatDate(post.created_at)} - {post.privacy || "Public post"}</p>
        </div>
      </header>
      <p className="post-content">{post.content}</p>
      {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
      <footer className="post-footer post-actions">
        <div className="button-row">
          <span>{post.privacy || "Public post"}</span>
          <span className="muted">View discussion</span>
        </div>
        {post.user_id === currentUser.id ? (
          <button
            className="text-button danger"
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDeletePost(post.id);
            }}
            disabled={loading}
          >
            Delete
          </button>
        ) : null}
      </footer>
    </article>
  );
}

export function FeedList({ posts, currentUser, onDeletePost, loading, onOpenPost }) {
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
        />
      ))}
    </div>
  );
}
