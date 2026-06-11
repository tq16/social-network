// Post composer (formerly PostComposer).
import { Avatar } from "../common/Avatar";

export function PostForm({ user, form, loading, onChange, onSubmit }) {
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
        <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onChange} />
        <select name="privacy" value={form.privacy} onChange={onChange}>
          <option value="public">Public</option>
          <option value="followers">Followers only</option>
          <option value="private">Selected followers only</option>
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
