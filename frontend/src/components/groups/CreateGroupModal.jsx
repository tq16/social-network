import { useEffect } from "react";

export function CreateGroupModal({ form, loading, onChange, onSubmit, onClose }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="group-modal-backdrop" onMouseDown={onClose} role="presentation">
      <section
        className="group-create-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-create-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close create group modal">
          X
        </button>
        <div className="group-modal-head">
          <h2 id="group-create-title">Create a New Group</h2>
        </div>
        <form className="group-modal-form" onSubmit={onSubmit}>
          <label>
            Group Name
            <input name="title" value={form.title} onChange={onChange} placeholder="Group name" autoFocus />
          </label>
          <label>
            Description
            <textarea name="description" value={form.description} onChange={onChange} rows="4" placeholder="What is this group about?" />
          </label>
          <button className="primary-button" type="submit" disabled={loading}>Create Group</button>
        </form>
      </section>
    </div>
  );
}
