// A single group card in the "Discover groups" grid.
export function GroupCard({ group, loading, onOpenGroup, onRequestJoin }) {
  return (
    <article
      className="group-card"
      role="button"
      tabIndex="0"
      onClick={() => onOpenGroup(group.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenGroup(group.id);
        }
      }}
    >
      <div className="group-card-top">
        <span className="group-icon" aria-hidden="true">
          {group.title?.[0]?.toUpperCase() || "G"}
        </span>
        <button
          className="group-open-button"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenGroup(group.id);
          }}
          disabled={loading}
          aria-label={`Open ${group.title}`}
        >
          →
        </button>
      </div>
      <h3>{group.title}</h3>
      <p>{group.description || "No description yet."}</p>
      <span className="group-badge">{group.member_count} members</span>
      <div className="button-row">
        {!group.is_member ? (
          <button
            className="ghost-button"
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onRequestJoin(group.id);
            }}
            disabled={loading}
          >
            Request to join
          </button>
        ) : null}
      </div>
    </article>
  );
}
