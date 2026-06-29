export function AuthLayout({ active, onNavigate, children }) {
  const isRegister = active === "register";

  function handleTabKeyDown(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") {
      return;
    }

    event.preventDefault();
    if (event.key === "ArrowLeft" || event.key === "Home") {
      onNavigate("/login");
      return;
    }
    onNavigate("/register");
  }

  return (
    <section className="auth-layout" data-auth-active={active}>
      <div className="auth-panel">
        {!isRegister ? (
          <header className="auth-branding">
            <div className="auth-logo" aria-label="SocialNet">
              <span className="auth-logo-mark">S</span>
              <span className="auth-logo-text">SocialNet</span>
            </div>

            <h1 className="auth-headline">Stay close.</h1>

            <p className="auth-brand-sub">For the people you care about.</p>
          </header>
        ) : null}

        <div className="auth-flow-card">
          <div
            className="auth-tabs"
            data-active={isRegister ? "register" : "login"}
            role="tablist"
            aria-label="Authentication"
            onKeyDown={handleTabKeyDown}
          >
            <span className="auth-tab-indicator" aria-hidden="true" />
            <button
              className={isRegister ? "auth-tab" : "auth-tab active"}
              type="button"
              role="tab"
              aria-selected={!isRegister}
              tabIndex={isRegister ? -1 : 0}
              onClick={() => onNavigate("/login")}
            >
              Login
            </button>
            <button
              className={isRegister ? "auth-tab active" : "auth-tab"}
              type="button"
              role="tab"
              aria-selected={isRegister}
              tabIndex={isRegister ? 0 : -1}
              onClick={() => onNavigate("/register")}
            >
              Register
            </button>
          </div>

          <div className="auth-form-slot">{children}</div>
        </div>
      </div>
      <div ></div>
    </section>
  );
}
