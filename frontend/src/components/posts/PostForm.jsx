// Post composer (formerly PostComposer).
import { Avatar } from "../common/Avatar";
import { UploadField } from "../common/UploadField";

export function PostForm({ user, form, loading, onChange, onSubmit, variant = "default" }) {
  if (variant === "modal") {
    return (
      <form id="create-post-form" className="composer-card composer-card-modal" onSubmit={onSubmit}>
        <select name="privacy" value={form.privacy} onChange={onChange}>
          <option value="public">Public</option>
          <option value="followers">Followers only</option>
          <option value="selected_followers">Close Friends</option>
        </select>
        {form.privacy === "private" ? (
          <input
            name="selected_followers"
            value={form.selected_followers}
            onChange={onChange}
            placeholder="Comma-separated follower usernames or emails"
          />
        ) : null}
        <textarea
          name="content"
          value={form.content}
          onChange={onChange}
          rows="5"
          placeholder="What's on your mind?"
        />
        <UploadField
          name="image_file"
          accept="image/jpeg,image/png,image/gif"
          file={form.image_file}
          onChange={onChange}
          title="Upload Post Image"
          disabled={loading}
        />
        <p className="inline-note">Images support JPEG, PNG, and GIF.</p>
      </form>
    );
  }

  return (
    <form className="composer-card" onSubmit={onSubmit}>
      <div className="composer-top">
        <Avatar user={user} />
        <textarea
          name="content"
          value={form.content}
          onChange={onChange}
          rows="3"
          placeholder="What's on your mind?"
        />
      </div>
      <div className="composer-tools composer-stack">
        <UploadField
          name="image_file"
          accept="image/jpeg,image/png,image/gif"
          file={form.image_file}
          onChange={onChange}
          title="Upload Post Image"
          disabled={loading}
        />
        <select name="privacy" value={form.privacy} onChange={onChange}>
          <option value="public">Public</option>
          <option value="followers">Followers only</option>
          <option value="selected_followers">Close Friends</option>
        </select>
        {form.privacy === "private" ? (
          <input
            name="selected_followers"
            value={form.selected_followers}
            onChange={onChange}
            placeholder="Comma-separated follower usernames or emails"
          />
        ) : null}
        <button className="primary-button" type="submit" disabled={loading}>
          Post
        </button>
      </div>
      <p className="inline-note">Images support JPEG, PNG, and GIF.</p>
    </form>
  );
}
