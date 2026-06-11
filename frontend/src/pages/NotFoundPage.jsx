// Shown for authenticated routes that don't match any known path.
export function NotFoundPage({ onBack }) {
  return (
    <section className="center-layout">
      <article className="empty-feed">
        <h3>Page not found.</h3>
        <p className="muted">The page you were looking for doesn&apos;t exist.</p>
        <button className="ghost-button" type="button" onClick={onBack}>
          Back to feed
        </button>
      </article>
    </section>
  );
}
