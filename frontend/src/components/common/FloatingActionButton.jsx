import { useEffect, useRef, useState } from "react";

export function FloatingActionButton({ loading, onCreateGroup, onCreatePost, onCreateEvent }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    function handlePointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  function runAction(action) {
    action?.();
    setOpen(false);
  }

  return (
    <div className="global-fab-wrap" ref={menuRef}>
      {open ? (
        <div className="global-fab-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => runAction(onCreateGroup)} disabled={loading || !onCreateGroup}>
            Create Group
          </button>
          <button type="button" role="menuitem" onClick={() => runAction(onCreatePost)} disabled={loading || !onCreatePost}>
            Create Post
          </button>
          <button type="button" role="menuitem" onClick={() => runAction(onCreateEvent)} disabled={loading || !onCreateEvent}>
            Create Event
          </button>
        </div>
      ) : null}

      <button
        className={open ? "global-fab open" : "global-fab"}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Create"
        aria-expanded={open}
      >
        +
      </button>
    </div>
  );
}
