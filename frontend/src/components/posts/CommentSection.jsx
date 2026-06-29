// Comment list + inline comment form for a post (formerly PostComments).
import { Avatar } from "../common/Avatar";
import { UploadField } from "../common/UploadField";
import { commentAuthorLabel, commentAvatarUser, formatDate } from "../../utils/helpers.jsx";

export function CommentSection({ postID, comments, currentUser, draft, loading, onDraftChange, onSubmit }) {
  return (
    <section className="post-comments">
      <CommentList comments={comments} currentUser={currentUser} />
      <CommentForm
        postID={postID}
        draft={draft}
        loading={loading}
        onDraftChange={onDraftChange}
        onSubmit={onSubmit}
      />
    </section>
  );
}

export function CommentList({ comments, currentUser }) {
  return (
    <div className="comment-list">
      {comments.length === 0 ? (
        <p className="muted">No comments yet.</p>
      ) : (
        comments.map((comment) => (
          <div className="comment-card" key={comment.id}>
            <Avatar user={commentAvatarUser(comment, currentUser)} className="tiny" />
            <strong>{commentAuthorLabel(comment, currentUser)}</strong>
            <p>{comment.content || "Image comment"}</p>
            {comment.image_url ? <img className="post-image" src={comment.image_url} alt="" /> : null}
            <span>{formatDate(comment.created_at)}</span>
          </div>
        ))
      )}
    </div>
  );
}

export function CommentForm({ postID, draft, loading, onDraftChange, onSubmit }) {
  return (
    <form className="comment-form-inline" onSubmit={(event) => onSubmit(postID, event)}>
      <textarea
        name="content"
        value={draft.content}
        onChange={(event) => onDraftChange(postID, event)}
        rows="3"
        placeholder="Write a comment"
      />
      <div className="comment-form-actions">
        <UploadField
          name="image_file"
          accept="image/jpeg,image/png,image/gif"
          file={draft.image_file}
          onChange={(event) => onDraftChange(postID, event)}
          title="Attach Comment Image"
          buttonLabel="Choose Image"
          disabled={loading}
        />
        <button className="primary-button" type="submit" disabled={loading}>Add comment</button>
      </div>
    </form>
  );
}
