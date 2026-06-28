import { useState } from "react";

import { EyeIcon, EyeOffIcon } from "../icons";

export function LoginForm({ form, loading, onChange, onSubmit, onGoRegister }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form className="auth-form compact" onSubmit={onSubmit}>
      <label className="field">
        <span className="field-label">Email or Nickname</span>
        <input
          name="login"
          value={form.login}
          onChange={onChange}
          placeholder="you@example.com"
          required
        />
      </label>

      <label className="field">
        <span className="field-label">Password</span>
        <span className="input-wrap">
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

      <button className="auth-submit" type="submit" disabled={loading}>
        {loading ? "Logging in..." : "Login"}
      </button>

      <p className="auth-foot">
        Don&apos;t have an account?{" "}
        <button className="auth-link" type="button" onClick={onGoRegister}>
          Register
        </button>
      </p>
    </form>
  );
}
