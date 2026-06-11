// A single group card in the "Discover groups" grid.
export function GroupCard({ group, loading, onOpenGroup, onRequestJoin }) {
  return (
    <article className="group-card">
      <div className="card-title-row">
        <h3>{group.title}</h3>
        <span className="group-badge">{group.member_count} members</span>
      </div>
      <p>{group.description || "No description yet."}</p>
      <div className="button-row">
        <button type="button" onClick={() => onOpenGroup(group.id)} disabled={loading}>Open</button>
        {!group.is_member ? (
          <button className="ghost-button" type="button" onClick={() => onRequestJoin(group.id)} disabled={loading}>
            Request to join
          </button>
        ) : null}
      </div>
    </article>
  );
}
