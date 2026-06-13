import { useEffect, useState } from "react";

export function CreateEventModal({
  groups,
  form,
  loading,
  onChange,
  onSubmit,
  onClose,
}) {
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
        aria-labelledby="event-create-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close create event modal">
          X
        </button>

        {!selectedGroup ? (
          <>
            <div className="event-modal-head">
              <p className="eyebrow">Create Event</p>
              <h2 id="event-create-title">Choose a Group</h2>
              <p>Select one of your groups before creating an event.</p>
            </div>

            {groups.length === 0 ? (
              <article className="event-empty-card">
                <p>You need to join or create a group before creating an event.</p>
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
              <p className="eyebrow">Create Event</p>
              <h2 id="event-create-title">{selectedGroup.title}</h2>
              <p>{selectedGroup.description || "No description yet."}</p>
            </div>

            <form className="event-modal-form" onSubmit={handleSubmit}>
              <label>
                Event title
                <input name="title" value={form.title} onChange={onChange} placeholder="Event title" autoFocus />
              </label>
              <label>
                Event description
                <textarea name="description" value={form.description} onChange={onChange} rows="3" placeholder="Event description" />
              </label>
              <label>
                Date/time
                <input name="event_time" type="datetime-local" value={form.event_time} onChange={onChange} />
              </label>
              <label>
                Voting closes after
                <select name="voting_duration_seconds" value={form.voting_duration_seconds} onChange={onChange} required>
                  <option value="5">5 seconds</option>
                  <option value="1800">30 minutes</option>
                  <option value="3600">1 hour</option>
                  <option value="21600">6 hours</option>
                  <option value="43200">12 hours</option>
                  <option value="86400">24 hours</option>
                </select>
              </label>

              <div className="event-modal-actions">
                <button className="ghost-button" type="button" onClick={() => setSelectedGroupID("")} disabled={loading}>
                  Back
                </button>
                <button className="ghost-button" type="button" onClick={onClose} disabled={loading}>
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={loading}>
                  Create Event
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
