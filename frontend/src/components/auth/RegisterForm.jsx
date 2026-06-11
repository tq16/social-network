// Registration form. Keeps every original field, name and handler — only the
// presentation (icons, show/hide password, compact layout) is styled.
import { useState } from "react";

import {
  ArrowRightIcon,
  AtIcon,
  CalendarIcon,
  EyeIcon,
  EyeOffIcon,
  ImageIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from "../icons";

export function RegisterForm({ form, loading, onChange, onSubmit, onGoLogin }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form className="auth-form register-form" onSubmit={onSubmit}>
      <div className="auth-form-head">
        <h2>Create your account</h2>
        <p>Join SocialNet and start connecting today.</p>
      </div>

      <div className="form-grid register-grid">
        <label className="field">
          <span className="field-label">Email</span>
          <span className="input-wrap">
            <MailIcon className="input-icon" />
            <input name="email" type="email" value={form.email} onChange={onChange} required />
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

        <label className="field">
          <span className="field-label">First Name</span>
          <span className="input-wrap">
            <UserIcon className="input-icon" />
            <input name="first_name" value={form.first_name} onChange={onChange} required />
          </span>
        </label>

        <label className="field">
          <span className="field-label">Last Name</span>
          <span className="input-wrap">
            <UserIcon className="input-icon" />
            <input name="last_name" value={form.last_name} onChange={onChange} required />
          </span>
        </label>

        <label className="field">
          <span className="field-label">Date Of Birth</span>
          <span className="input-wrap">
            <CalendarIcon className="input-icon" />
            <input
              name="date_of_birth"
              type="date"
              value={form.date_of_birth}
              onChange={onChange}
              required
            />
          </span>
        </label>
      </div>

      <section className="register-profile-section">
        <div>
          <h3>Profile details</h3>
          <p className="inline-note">Optional now, easy to change later.</p>
        </div>
        <div className="form-grid register-grid">
          <label className="field">
            <span className="field-label">Avatar Image</span>
            <input name="avatar_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onChange} />
          </label>

          <label className="field">
            <span className="field-label">Avatar URL</span>
            <span className="input-wrap">
              <ImageIcon className="input-icon" />
              <input name="avatar_url" value={form.avatar_url} onChange={onChange} />
            </span>
          </label>

          <label className="field">
            <span className="field-label">Nickname</span>
            <span className="input-wrap">
              <AtIcon className="input-icon" />
              <input name="nickname" value={form.nickname} onChange={onChange} />
            </span>
          </label>

          <label className="field">
            <span className="field-label">About Me</span>
            <textarea name="about_me" value={form.about_me} onChange={onChange} rows="2" />
          </label>

          <label className="checkbox-row">
            <input name="is_private" type="checkbox" checked={Boolean(form.is_private)} onChange={onChange} />
            <span>Private profile</span>
          </label>
        </div>
      </section>

      <button className="auth-submit" type="submit" disabled={loading}>
        <span>{loading ? "Creating account…" : "Create account"}</span>
        <ArrowRightIcon className="auth-submit-arrow" />
      </button>

      <div className="auth-divider" />

      <p className="auth-foot">
        Already have an account?{" "}
        <button className="auth-link" type="button" onClick={onGoLogin}>
          Login
        </button>
      </p>
    </form>
  );
}
