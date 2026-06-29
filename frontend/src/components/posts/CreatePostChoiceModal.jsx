import { useEffect } from "react";

export function CreatePostChoiceModal({ onGeneralPost, onGroupPost, onClose }) {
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
    <div className="event-modal-backdrop" onMouseDown={onClose} role="presentation">
      <section
        className="event-create-modal post-choice-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="post-choice-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close create post options">
          X
        </button>
        <div className="event-modal-head">
          <p className="eyebrow">Create Post</p>
          <h2 id="post-choice-title">Choose Post Type</h2>
          <p>Select where you want to publish.</p>
        </div>
        <div className="post-choice-grid">
          <button className="event-group-card" type="button" onClick={onGeneralPost}>
            <strong>General Post</strong>
            <span>Post to your main feed.</span>
          </button>
          <button className="event-group-card" type="button" onClick={onGroupPost}>
            <strong>Group Post</strong>
            <span>Post inside one of your groups.</span>
          </button>
        </div>
      </section>
    </div>
  );
}
