// Transient status toast shown at the bottom of the screen.
export function StatusPill({ status }) {
  return (
    <div className="status-pill">
      <span className="status-dot" />
      <span>{status}</span>
    </div>
  );
}
