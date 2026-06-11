// Login form (email/nickname + password with show/hide), submit + footer link.
import { useState } from "react";

import { ArrowRightIcon, EyeIcon, EyeOffIcon, LockIcon, MailIcon } from "../icons";

export function LoginForm({ form, loading, onChange, onSubmit, onGoRegister }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form className="auth-form compact" onSubmit={onSubmit}>
      <div className="auth-form-head">
        <h2>Welcome back!</h2>
        <p>Login to your account to continue</p>
      </div>

      <label className="field">
        <span className="field-label">Email or Nickname</span>
        <span className="input-wrap">
          <MailIcon className="input-icon" />
          <input
            name="login"
            value={form.login}
            onChange={onChange}
            placeholder="you@example.com"
            required
          />
        </span>
      </label>

      <label className="field">
        <span className="field-label">Password</span>
        <span className="input-wrap">
          <LockIcon className="input-icon" />
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={onChange}
            placeholder="••••••••"
            required
          />
          <button
            type="button"
            className="input-eye"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </span>
      </label>

      <a className="auth-forgot" href="#" onClick={(event) => event.preventDefault()}>
        Forgot password?
      </a>

      <button className="auth-submit" type="submit" disabled={loading}>
        <span>{loading ? "Logging in…" : "Login"}</span>
        <ArrowRightIcon className="auth-submit-arrow" />
      </button>

      <div className="auth-divider" />

      <p className="auth-foot">
        Don&apos;t have an account?{" "}
        <button className="auth-link" type="button" onClick={onGoRegister}>
          Register
        </button>
      </p>
    </form>
  );
}
