import { useEffect, useState } from "react";

import { UploadField } from "../common/UploadField";

export function CreateGroupPostModal({ groups, form, loading, onChange, onSubmit, onClose }) {
  const [selectedGroupID, setSelectedGroupID] = useState("");
  const selectedGroup = groups.find((group) => String(group.id) === String(selectedGroupID));

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function handleSubmit(event) {
    onSubmit(event, selectedGroupID);
  }

  return (
    <div className="event-modal-backdrop" onMouseDown={onClose} role="presentation">
      <section
        className="event-create-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-post-create-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close create group post modal">
          X
        </button>

        {!selectedGroup ? (
          <>
            <div className="event-modal-head">
              <p className="eyebrow">Create Group Post</p>
              <h2 id="group-post-create-title">Choose a Group</h2>
              <p>Select one of your groups before posting.</p>
            </div>

            {groups.length === 0 ? (
              <article className="event-empty-card">
                <p>You need to join or create a group before creating a group post.</p>
              </article>
            ) : (
              <div className="event-group-list">
                {groups.map((group) => (
                  <button
                    key={group.id}
                    className="event-group-card"
                    type="button"
                    onClick={() => setSelectedGroupID(String(group.id))}
                    disabled={loading}
                  >
                    <strong>{group.title}</strong>
                    <span>{group.description || "No description yet."}</span>
                    <small>{group.member_count} members</small>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="event-modal-head">
              <p className="eyebrow">Create Group Post</p>
              <h2 id="group-post-create-title">{selectedGroup.title}</h2>
              <p>{selectedGroup.description || "No description yet."}</p>
            </div>

            <form className="event-modal-form" onSubmit={handleSubmit}>
              <label>
                Post text
                <textarea name="content" value={form.content} onChange={onChange} rows="4" placeholder="Share something with the group" autoFocus />
              </label>
              <UploadField
                name="image_file"
                accept="image/jpeg,image/png,image/gif"
                file={form.image_file}
                onChange={onChange}
                title="Upload Group Post Image"
                disabled={loading}
              />

              <div className="event-modal-actions">
                <button className="ghost-button" type="button" onClick={() => setSelectedGroupID("")} disabled={loading}>
                  Back
                </button>
                <button className="ghost-button" type="button" onClick={onClose} disabled={loading}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={loading}>
                  Post
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
