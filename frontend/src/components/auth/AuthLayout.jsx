// Shared split-card shell for the auth screens: branding on the left, the
// Login/Register tab switcher + form slot on the right.
import { BellIcon, LinkIcon, ShareIcon, UsersIcon } from "../icons";

const AUTH_FEATURES = [
  {
    Icon: LinkIcon,
    title: "Stay Connected",
    text: "Follow friends and build your network.",
  },
  {
    Icon: ShareIcon,
    title: "Share Moments",
    text: "Post updates and share what matters.",
  },
  {
    Icon: BellIcon,
    title: "Get Notified",
    text: "Never miss important updates.",
  },
];

function AuthBranding() {
  return (
    <aside className="auth-brand" aria-hidden="false">
      <div className="auth-brand-glow" />
      <div className="auth-orbit auth-orbit-1" />
      <div className="auth-orbit auth-orbit-2" />
      <span className="auth-float auth-float-1">
        <UsersIcon />
      </span>
      <span className="auth-float auth-float-2">
        <ShareIcon />
      </span>
      <span className="auth-float auth-float-3">
        <BellIcon />
      </span>

      <div className="auth-brand-content">
        <div className="auth-logo">
          <span className="auth-logo-mark">
            <UsersIcon />
          </span>
          <span className="auth-logo-text">SocialNet</span>
        </div>

        <h1 className="auth-headline">
          Connect.
          <br />
          Share.
          <br />
          <span className="gradient-text">Be Social.</span>
        </h1>

        <p className="auth-brand-sub">
          Join our community to connect with friends, share moments and stay updated with the world.
        </p>

        <ul className="auth-feature-list">
          {AUTH_FEATURES.map(({ Icon: FeatureIcon, title, text }) => (
            <li className="auth-feature" key={title}>
              <span className="auth-feature-icon">
                <FeatureIcon />
              </span>
              <span className="auth-feature-copy">
                <strong>{title}</strong>
                <span>{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="auth-skyline" />
    </aside>
  );
}

export function AuthLayout({ active, onNavigate, children }) {
  return (
    <section className="auth-layout">
      <div className="auth-split-card">
        <AuthBranding />
        <div className="auth-right">
          <div className="auth-tabs" role="tablist">
            <button
              className={active === "register" ? "auth-tab" : "auth-tab active"}
              type="button"
              role="tab"
              aria-selected={active !== "register"}
              onClick={() => onNavigate("/login")}
            >
              Login
            </button>
            <button
              className={active === "register" ? "auth-tab active" : "auth-tab"}
              type="button"
              role="tab"
              aria-selected={active === "register"}
              onClick={() => onNavigate("/register")}
            >
              Register
            </button>
          </div>

          <div className="auth-right-scroll">{children}</div>
        </div>
      </div>
    </section>
  );
}
