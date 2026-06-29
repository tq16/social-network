export function BackButton({ children, className = "", type = "button", ...props }) {
  const classes = ["back-button", className].filter(Boolean).join(" ");

  return (
    <button className={classes} type={type} {...props}>
      <svg className="back-button-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="m15 18-6-6 6-6" />
      </svg>
      <span>{children}</span>
    </button>
  );
}
