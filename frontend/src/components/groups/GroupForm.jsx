// "New Group" creation card.
export function GroupForm({ form, loading, onChange, onSubmit }) {
  return (
    <article className="composer-card">
      <div className="feed-header">
        <div>
          <p className="eyebrow">Create</p>
          <h2>New Group</h2>
        </div>
      </div>
      <form className="tool-form" onSubmit={onSubmit}>
        <input name="title" value={form.title} onChange={onChange} placeholder="Group title" />
        <textarea name="description" value={form.description} onChange={onChange} rows="3" placeholder="What is this group about?" />
        <button className="primary-button" type="submit" disabled={loading}>Create group</button>
      </form>
    </article>
  );
}
