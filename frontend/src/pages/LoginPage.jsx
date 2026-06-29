// Login page: branding shell + login form.
import { AuthLayout } from "../components/auth/AuthLayout";
import { LoginForm } from "../components/auth/LoginForm";

export function LoginPage({ form, loading, onChange, onSubmit, onNavigate }) {
  return (
    <AuthLayout active="login" onNavigate={onNavigate}>
      <LoginForm
        form={form}
        loading={loading}
        onChange={onChange}
        onSubmit={onSubmit}
        onGoRegister={() => onNavigate("/register")}
      />

      <section className="developer-credits" aria-labelledby="developer-credits-title">
        <h2 id="developer-credits-title">Project Developers</h2>
        <a
          className="developer-credit-row"
          href="https://learn.reboot01.com/intra/bahrain/users/6516?event=763"
          target="_blank"
          rel="noreferrer"
        >
          <span className="developer-credit-copy">
            <span className="developer-role">👑 Team Lead</span>
            <strong>Taqi Sarhan</strong>
          </span>
          <span className="developer-profile-link">
            <span className="developer-profile-arrow" aria-hidden="true">
              ↗
            </span>
            View Profile
          </span>
        </a>

        <a
          className="developer-credit-row"
          href="https://learn.reboot01.com/intra/bahrain/users/7619?event=763"
          target="_blank"
          rel="noreferrer"
        >
          <span className="developer-credit-copy">
            <span className="developer-role">💻 Developer</span>
            <strong>Salman Mohammed</strong>
          </span>
          <span className="developer-profile-link">
            <span className="developer-profile-arrow" aria-hidden="true">
              ↗
            </span>
            View Profile
          </span>
        </a>
      </section>
    </AuthLayout>
  );
}
