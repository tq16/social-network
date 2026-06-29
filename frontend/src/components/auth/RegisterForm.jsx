import { useEffect, useId, useMemo, useRef, useState } from "react";

import {
  AlertCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  EyeIcon,
  EyeOffIcon,
  UploadCloudIcon,
  XIcon,
} from "../icons";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ACCEPTED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/gif"]);

export function RegisterForm({ form, loading, status = "", onChange, onSubmit, onGoLogin }) {
  const [showPassword, setShowPassword] = useState(false);
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState({});
  const optionalPanelID = useId();
  const clientErrors = useMemo(() => getClientErrors(form), [form]);
  const serverErrors = useMemo(() => getServerErrors(status, form), [status, form]);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const initials = useMemo(() => getInitials(form), [form]);
  const passwordDetails = useMemo(() => getPasswordDetails(form.password), [form.password]);
  function markTouched(name) {
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  function handleChange(event) {
    markTouched(event.target.name);
    onChange(event);
  }

  function handleBlur(event) {
    markTouched(event.target.name);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setSubmitted(true);

    if (Object.keys(clientErrors).length > 0) {
      return;
    }

    onSubmit(event);
  }

  function feedbackFor(name) {
    const shouldShow = submitted || touched[name] || Boolean(serverErrors[name]);
    const error = shouldShow ? clientErrors[name] || serverErrors[name] || "" : "";
    const success = shouldShow && !error && isComplete(name, form);
    return { error, success };
  }

  const emailFeedback = feedbackFor("email");
  const passwordFeedback = feedbackFor("password");
  const firstNameFeedback = feedbackFor("first_name");
  const lastNameFeedback = feedbackFor("last_name");
  const birthFeedback = feedbackFor("date_of_birth");
  const nicknameFeedback = feedbackFor("nickname");
  const genericServerError = getGenericServerError(status);

  return (
    <form className="auth-form register-form" onSubmit={handleSubmit} noValidate>
      <div className="register-form-grid">
        <div className="register-form-column register-form-column-left">
          <header className="register-form-header">
            <span className="register-kicker">Start your profile</span>
            <h2>Create your account</h2>
            <p>Begin with the essentials. The profile details can stay light.</p>
          </header>

          <section className="register-section register-account-section" aria-labelledby="register-account-title">
            <SectionHeader
              title="Account"
              id="register-account-title"
              helper="Use an email you can access."
            />

            <div className="register-row">
              <TextField
                name="email"
                label="Email"
                type="email"
                value={form.email}
                autoComplete="email"
                placeholder="you@example.com"
                disabled={loading}
                error={emailFeedback.error}
                success={emailFeedback.success}
                onBlur={handleBlur}
                onChange={handleChange}
              />

              <PasswordField
                value={form.password}
                disabled={loading}
                showPassword={showPassword}
                feedback={passwordFeedback}
                passwordDetails={passwordDetails}
                onBlur={handleBlur}
                onChange={handleChange}
                onToggle={() => setShowPassword((value) => !value)}
              />
            </div>
          </section>
        </div>

        <div className="register-form-column register-form-column-right">
          <section className="register-section" aria-labelledby="register-personal-title">
            <SectionHeader
              title="Personal"
              id="register-personal-title"
              helper="This is how people recognize you."
            />

            <div className="register-row">
              <TextField
                name="first_name"
                label="First Name"
                value={form.first_name}
                autoComplete="given-name"
                placeholder="Salman"
                disabled={loading}
                error={firstNameFeedback.error}
                success={firstNameFeedback.success}
                onBlur={handleBlur}
                onChange={handleChange}
              />

              <TextField
                name="last_name"
                label="Last Name"
                value={form.last_name}
                autoComplete="family-name"
                placeholder="Khan"
                disabled={loading}
                error={lastNameFeedback.error}
                success={lastNameFeedback.success}
                onBlur={handleBlur}
                onChange={handleChange}
              />

              <TextField
                name="nickname"
                label="Nickname"
                value={form.nickname}
                autoComplete="nickname"
                placeholder="Optional"
                disabled={loading}
                error={nicknameFeedback.error}
                success={nicknameFeedback.success}
                onBlur={handleBlur}
                onChange={handleChange}
              />

              <DateField
                value={form.date_of_birth}
                max={today}
                disabled={loading}
                feedback={birthFeedback}
                onBlur={handleBlur}
                onChange={handleChange}
              />
            </div>
          </section>

          <section
            className={optionalOpen ? "register-section register-optional is-open" : "register-section register-optional"}
            aria-labelledby="register-optional-title"
          >
            <button
              className="register-optional-trigger"
              type="button"
              aria-expanded={optionalOpen}
              aria-controls={optionalPanelID}
              onClick={() => setOptionalOpen((value) => !value)}
            >
              <span>
                <span className="register-optional-title" id="register-optional-title">
                  Optional
                </span>
                <span className="register-optional-helper">Nickname, photo, bio, and privacy.</span>
              </span>
              <ChevronDownIcon className="register-optional-icon" />
            </button>

            <div className="register-optional-panel" id={optionalPanelID} hidden={!optionalOpen}>
              <div className="register-optional-fields">
                <label className="register-toggle">
                  <span className="register-toggle-copy">
                    <span>Private Profile</span>
                    <small>{form.is_private ? "On" : "Off"}</small>
                  </span>
                  <input
                    name="is_private"
                    type="checkbox"
                    checked={Boolean(form.is_private)}
                    onChange={handleChange}
                    disabled={loading}
                  />
                  <span className="register-toggle-track" aria-hidden="true">
                    <span className="register-toggle-thumb" />
                  </span>
                </label>

                <TextAreaField
                  name="about_me"
                  label="About Me"
                  value={form.about_me}
                  placeholder="A short intro"
                  disabled={loading}
                  onBlur={handleBlur}
                  onChange={handleChange}
                />
              </div>

              <ProfilePhotoInput
                file={form.avatar_file}
                initials={initials}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          </section>
        </div>
      </div>

      {genericServerError ? (
        <p className="register-server-note" role="status">
          <AlertCircleIcon />
          <span>{genericServerError}</span>
        </p>
      ) : null}

      <button className="auth-submit" type="submit" disabled={loading}>
        {loading ? <span className="auth-submit-spinner" aria-hidden="true" /> : null}
        <span>{loading ? "Creating account..." : "Create Account"}</span>
      </button>

      <p className="auth-foot">
        Already have an account?{" "}
        <button className="auth-link" type="button" onClick={onGoLogin}>
          Login
        </button>
      </p>
    </form>
  );
}

function SectionHeader({ title, id, helper }) {
  return (
    <div className="register-section-header">
      <h3 id={id}>{title}</h3>
      {helper ? <p>{helper}</p> : null}
    </div>
  );
}

function TextField({
  name,
  label,
  type = "text",
  value,
  placeholder,
  helper = "",
  autoComplete,
  disabled,
  error,
  success,
  onBlur,
  onChange,
}) {
  const inputID = useId();
  const helperID = `${inputID}-helper`;
  const errorID = `${inputID}-error`;
  const describedBy = [helper ? helperID : "", error ? errorID : ""].filter(Boolean).join(" ");

  return (
    <label className={fieldClass(error, success)} htmlFor={inputID}>
      <span className="field-label">{label}</span>
      <span className="field-control">
        <input
          id={inputID}
          name={name}
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          aria-required={isRequiredField(name)}
          maxLength={name === "nickname" ? 40 : 120}
          disabled={disabled}
          onBlur={onBlur}
          onChange={onChange}
        />
        {success ? <CheckIcon className="field-state-icon is-success" /> : null}
        {error ? <AlertCircleIcon className="field-state-icon is-error" /> : null}
      </span>
      {helper ? (
        <span className="field-helper" id={helperID}>
          {helper}
        </span>
      ) : null}
      {error ? (
        <span className="field-error" id={errorID}>
          {error}
        </span>
      ) : null}
    </label>
  );
}

function PasswordField({
  value,
  disabled,
  showPassword,
  feedback,
  passwordDetails,
  onBlur,
  onChange,
  onToggle,
}) {
  const inputID = useId();
  const errorID = `${inputID}-error`;
  const checklistID = `${inputID}-checklist`;

  return (
    <label className={fieldClass(feedback.error, feedback.success)} htmlFor={inputID}>
      <span className="field-label">Password</span>
      <span className="field-control password-control">
        <input
          id={inputID}
          name="password"
          type={showPassword ? "text" : "password"}
          value={value}
          placeholder="8+ characters"
          autoComplete="new-password"
          aria-invalid={Boolean(feedback.error)}
          aria-describedby={[feedback.error ? errorID : "", checklistID].filter(Boolean).join(" ")}
          aria-required="true"
          disabled={disabled}
          onBlur={onBlur}
          onChange={onChange}
        />
        {feedback.success ? <CheckIcon className="field-state-icon is-success password-state" /> : null}
        {feedback.error ? <AlertCircleIcon className="field-state-icon is-error password-state" /> : null}
        <button
          type="button"
          className="input-eye"
          onClick={onToggle}
          disabled={disabled}
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </span>

      <div className="password-meter" data-strength={passwordDetails.level}>
        <span />
        <span />
        <span />
        <small>{passwordDetails.label}</small>
      </div>

      <ul className="password-checklist" id={checklistID} aria-label="Password requirements">
        {passwordDetails.checks.map((check) => (
          <li className={check.met ? "is-met" : ""} key={check.label}>
            <CheckIcon />
            <span>{check.label}</span>
          </li>
        ))}
      </ul>

      {feedback.error ? (
        <span className="field-error" id={errorID}>
          {feedback.error}
        </span>
      ) : null}
    </label>
  );
}

function DateField({ value, max, disabled, feedback, onBlur, onChange }) {
  const inputID = useId();
  const errorID = `${inputID}-error`;

  return (
    <label className={fieldClass(feedback.error, feedback.success)} htmlFor={inputID}>
      <span className="field-label">Date of Birth</span>
      <span className="field-control date-control">
        <input
          id={inputID}
          name="date_of_birth"
          type="date"
          value={value}
          max={max}
          aria-invalid={Boolean(feedback.error)}
          aria-describedby={feedback.error ? errorID : undefined}
          aria-required="true"
          disabled={disabled}
          onBlur={onBlur}
          onChange={onChange}
        />
        {feedback.success ? <CheckIcon className="field-state-icon is-success date-state" /> : null}
        {feedback.error ? <AlertCircleIcon className="field-state-icon is-error date-state" /> : null}
      </span>
      {feedback.error ? (
        <span className="field-error" id={errorID}>
          {feedback.error}
        </span>
      ) : null}
    </label>
  );
}

function TextAreaField({ name, label, value, placeholder, disabled, onBlur, onChange }) {
  const inputID = useId();
  const helperID = `${inputID}-helper`;

  return (
    <label className="field field--full" htmlFor={inputID}>
      <span className="field-label">
        {label} <span>Optional</span>
      </span>
      <textarea
        id={inputID}
        name={name}
        value={value}
        placeholder={placeholder}
        maxLength={240}
        aria-describedby={helperID}
        disabled={disabled}
        rows="2"
        onBlur={onBlur}
        onChange={onChange}
      />
      <span className="field-helper" id={helperID}>
        {240 - (value?.length || 0)} characters remaining.
      </span>
    </label>
  );
}

function ProfilePhotoInput({ file, initials, onChange, disabled }) {
  const inputID = useId();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const previewURL = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  useEffect(() => {
    if (!file) {
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }, [file]);

  useEffect(() => {
    return () => {
      if (previewURL) {
        URL.revokeObjectURL(previewURL);
      }
    };
  }, [previewURL]);

  function commitFile(nextFile) {
    if (!nextFile) {
      return;
    }

    if (!ACCEPTED_AVATAR_TYPES.has(nextFile.type)) {
      setError("Use a JPG, PNG, or GIF image.");
      return;
    }

    if (nextFile.size > MAX_AVATAR_SIZE) {
      setError("Choose an image under 5 MB.");
      return;
    }

    setError("");
    onChange({
      target: {
        name: "avatar_file",
        type: "file",
        files: [nextFile],
      },
    });
  }

  function clearFile() {
    setError("");
    onChange({
      target: {
        name: "avatar_file",
        type: "file",
        files: [],
      },
    });
  }

  function handleInputChange(event) {
    commitFile(event.target.files?.[0]);
  }

  function handleDrop(event) {
    event.preventDefault();
    if (disabled) {
      return;
    }
    setIsDragging(false);
    commitFile(event.dataTransfer.files?.[0]);
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  }

  return (
    <div
      className={[
        "register-photo-field",
        file ? "has-file" : "",
        isDragging ? "is-dragging" : "",
        disabled ? "is-disabled" : "",
        error ? "is-error" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <input
        ref={inputRef}
        id={inputID}
        className="register-photo-input"
        name="avatar_file"
        type="file"
        accept="image/jpeg,image/png,image/gif"
        onChange={handleInputChange}
        disabled={disabled}
        aria-label="Profile picture"
      />

      <label className="register-photo-preview" htmlFor={inputID} aria-disabled={disabled}>
        {previewURL ? <img src={previewURL} alt="" /> : <span>{initials}</span>}
        <span className="register-photo-crop">{file ? "Crop" : <UploadCloudIcon />}</span>
      </label>

      <div className="register-photo-copy">
        <span>Profile Picture</span>
        <small>{file ? file.name : "Click or drop image."}</small>
        {error ? <small className="register-photo-error">{error}</small> : null}
      </div>

      <div className="register-photo-actions">
        {file ? (
          <button
            className="register-remove-photo"
            type="button"
            onClick={clearFile}
            disabled={disabled}
            aria-label="Remove profile picture"
          >
            <XIcon />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function getClientErrors(form) {
  const errors = {};
  const email = form.email?.trim() || "";
  const firstName = form.first_name?.trim() || "";
  const lastName = form.last_name?.trim() || "";
  const dateOfBirth = form.date_of_birth?.trim() || "";

  if (!email) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Use a valid email address.";
  }

  if (!form.password) {
    errors.password = "Create a password.";
  } else if (form.password.length < 8) {
    errors.password = "Use at least 8 characters.";
  }

  if (!firstName) {
    errors.first_name = "Enter your first name.";
  }

  if (!lastName) {
    errors.last_name = "Enter your last name.";
  }

  if (!dateOfBirth) {
    errors.date_of_birth = "Enter your date of birth.";
  } else if (Number.isNaN(new Date(`${dateOfBirth}T00:00:00`).getTime())) {
    errors.date_of_birth = "Use a valid date.";
  } else if (dateOfBirth > new Date().toISOString().slice(0, 10)) {
    errors.date_of_birth = "Date of birth cannot be in the future.";
  }

  return errors;
}

function getServerErrors(status, form) {
  const message = String(status || "").toLowerCase();
  if (!message) {
    return {};
  }

  if (message.includes("email or nickname")) {
    return form.nickname?.trim()
      ? {
          email: "That email or nickname is already taken.",
          nickname: "That email or nickname is already taken.",
        }
      : { email: "That email is already taken." };
  }

  if (message.includes("invalid email")) {
    return { email: "Use a valid email address." };
  }

  if (message.includes("password")) {
    return { password: "Use at least 8 characters." };
  }

  if (message.includes("first_name") || message.includes("last_name")) {
    return {
      first_name: "Enter your first name.",
      last_name: "Enter your last name.",
    };
  }

  if (message.includes("date_of_birth")) {
    return { date_of_birth: "Use a valid date of birth." };
  }

  return {};
}

function getGenericServerError(status) {
  if (!status) {
    return "";
  }

  if (Object.keys(getServerErrors(status, {})).length > 0) {
    return "";
  }

  const normalized = String(status).trim();
  if (!normalized || normalized.toLowerCase().includes("success")) {
    return "";
  }

  return normalized;
}

function getPasswordDetails(password) {
  const value = password || "";
  const checks = [
    { label: "8 characters", met: value.length >= 8 },
    { label: "Uppercase", met: /[A-Z]/.test(value) },
    { label: "Number", met: /\d/.test(value) },
  ];
  const score = checks.filter((check) => check.met).length + (value.length >= 12 ? 1 : 0);

  if (!value) {
    return { checks, level: "empty", label: "Strength" };
  }
  if (score <= 1) {
    return { checks, level: "weak", label: "Weak" };
  }
  if (score === 2) {
    return { checks, level: "fair", label: "Fair" };
  }
  if (score === 3) {
    return { checks, level: "strong", label: "Strong" };
  }
  return { checks, level: "excellent", label: "Excellent" };
}

function isComplete(name, form) {
  if (name === "email") {
    return EMAIL_PATTERN.test(form.email?.trim() || "");
  }
  if (name === "password") {
    return (form.password || "").length >= 8;
  }
  if (name === "first_name") {
    return Boolean(form.first_name?.trim());
  }
  if (name === "last_name") {
    return Boolean(form.last_name?.trim());
  }
  if (name === "date_of_birth") {
    return Boolean(form.date_of_birth);
  }
  if (name === "nickname") {
    return Boolean(form.nickname?.trim());
  }
  return false;
}

function isRequiredField(name) {
  return ["email", "password", "first_name", "last_name", "date_of_birth"].includes(name);
}

function fieldClass(error, success) {
  return ["field", error ? "is-error" : "", success ? "is-success" : ""].filter(Boolean).join(" ");
}

function getInitials(form) {
  const first = form.first_name?.trim()?.[0] || "";
  const last = form.last_name?.trim()?.[0] || "";
  const fromName = `${first}${last}`.toUpperCase();
  if (fromName) {
    return fromName;
  }

  const emailName = form.email?.trim()?.[0] || "S";
  return emailName.toUpperCase();
}
