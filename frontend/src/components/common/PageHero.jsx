// Reusable page header with optional stat tiles.
export function PageHero({ eyebrow, title, subtitle, stats = [] }) {
  return (
    <article className="page-hero">
      <div className="page-hero-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {stats.length ? (
        <div className="page-hero-stats">
          {stats.map((item) => (
            <div className="page-hero-stat" key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}
