// Shown for authenticated routes that don't match any known path.
import { BackButton } from "../components/common/BackButton";

export function NotFoundPage({ onBack }) {
  return (
    <section className="center-layout">
      <BackButton onClick={onBack}>Back to feed</BackButton>
      <article className="empty-feed">
        <h3>Page not found.</h3>
        <p className="muted">The page you were looking for doesn&apos;t exist.</p>
      </article>
    </section>
  );
}
