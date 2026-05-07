import { useEffect, useState } from "react";

const initialRegisterForm = {
  email: "",
  password: "",
  first_name: "",
  last_name: "",
  date_of_birth: "",
  avatar_url: "",
  nickname: "",
  about_me: "",
  is_private: false,
};

const initialLoginForm = {
  login: "",
  password: "",
};

export default function App() {
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [currentUser, setCurrentUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [editProfileForm, setEditProfileForm] = useState({
    first_name: "",
    last_name: "",
    nickname: "",
    about_me: "",
    avatar_url: "",
  });
  const [viewUserID, setViewUserID] = useState("");
  const [viewedProfile, setViewedProfile] = useState(null);
  const [status, setStatus] = useState("Checking current session...");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
  void (async () => {
    try {
      await loadCurrentUser();
      await loadMyProfile();
    } catch {
      // loadCurrentUser already handles no-session state
    }
  })();
}, []);

  useEffect(() => {
    if (!myProfile) return;
    setEditProfileForm({
      first_name: myProfile.first_name || "",
      last_name: myProfile.last_name || "",
      nickname: myProfile.nickname || "",
      about_me: myProfile.about_me || "",
      avatar_url: myProfile.avatar_url || "",
    });
  }, [myProfile]);



  async function loadMyProfile() {
    try {
      const data = await request("/profile/me");
      setMyProfile(data.profile || null);
    } catch {
      setMyProfile(null);
    }
  }


  async function request(path, options = {}) {
    const response = await fetch(path, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: "include",
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
      throw new Error(data?.error || `Request failed with status ${response.status}`);
    }

    return data;
  }

  async function loadCurrentUser() {
    try {
      const data = await request("/auth/me");
      setCurrentUser(data.user);
      setStatus("Session is active.");
    } catch {
      setCurrentUser(null);
      setMyProfile(null);
      setStatus("No active session.");
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const registeredLogin = (registerForm.nickname || registerForm.email || "").trim();
      const data = await request("/auth/register", {
        method: "POST",
        body: registerForm,
      });

      setStatus((data.message || "User registered successfully.") + " You can now log in.");
      setLoginForm((prev) => ({
        ...prev,
        login: registeredLogin,
      }));
      setRegisterForm(initialRegisterForm);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const data = await request("/auth/login", {
        method: "POST",
        body: loginForm,
      });

      setCurrentUser(data.user || null);
      setStatus(data.message || "Login successful.");
      setLoginForm(initialLoginForm);
      await loadCurrentUser();
      await loadMyProfile();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);

    try {
      const data = await request("/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setStatus(data.message || "Logout successful.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefreshMe() {
    setLoading(true);

    try {
      await loadCurrentUser();
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProfile(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const data = await request("/profile/me", {
        method: "PATCH",
        body: editProfileForm,
      });
      setStatus(data.message || "Profile updated.");
      await loadMyProfile();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleTogglePrivacy(event) {
    const isPrivate = event.target.checked;
    setLoading(true);

    try {
      const data = await request("/profile/me/privacy", {
        method: "PATCH",
        body: { is_private: isPrivate },
      });
      setStatus(data.message || "Privacy updated.");
      await loadMyProfile();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleViewProfile(event) {
    event.preventDefault();
    if (!viewUserID.trim()) return;

    setLoading(true);
    try {
      const data = await request(`/profiles/${viewUserID.trim()}`);
      setViewedProfile(data.profile || null);
      setStatus("Profile loaded.");
    } catch (error) {
      setViewedProfile(null);
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }


  function updateRegisterField(event) {
    const { name, value, type, checked } = event.target;
    setRegisterForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function updateLoginField(event) {
    const { name, value } = event.target;
    setLoginForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function updateEditProfileField(event) {
    const { name, value } = event.target;
    setEditProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  

  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Backend Auth Tester</p>
        <h1>Register, log in, check session, and log out.</h1>
        <p className="subtitle">
          This page is only for testing your Go auth routes quickly while you build the
          social network backend.
        </p>
      </section>

      <section className="status-card">
        <div>
          <h2>Session Status</h2>
          <p>{status}</p>
        </div>
        <div className="status-actions">
          <button onClick={handleRefreshMe} disabled={loading}>
            Refresh /auth/me
          </button>
          <button onClick={handleLogout} disabled={loading}>
            Logout
          </button>
        </div>
      </section>

      <section className="current-user-card">
        <h2>Current User</h2>
        {currentUser ? (
          <pre>{JSON.stringify(currentUser, null, 2)}</pre>
        ) : (
          <p>No logged-in user yet.</p>
        )}
      </section>

      <section className="current-user-card">
        <h2>My Profile</h2>
        {myProfile ? <pre>{JSON.stringify(myProfile, null, 2)}</pre> : <p>No profile loaded.</p>}
      </section>

      <section className="current-user-card">
        <h2>Privacy</h2>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={Boolean(myProfile?.is_private)}
            onChange={handleTogglePrivacy}
            disabled={loading || !currentUser}
          />
          Private profile
        </label>
      </section>

      <section className="current-user-card">
        <form className="panel" onSubmit={handleUpdateProfile}>
          <h2>Edit Profile</h2>

          <label>
            First Name
            <input
              name="first_name"
              value={editProfileForm.first_name}
              onChange={updateEditProfileField}
              required
            />
          </label>

          <label>
            Last Name
            <input
              name="last_name"
              value={editProfileForm.last_name}
              onChange={updateEditProfileField}
              required
            />
          </label>

          <label>
            Nickname
            <input
              name="nickname"
              value={editProfileForm.nickname}
              onChange={updateEditProfileField}
            />
          </label>

          <label>
            About Me
            <textarea
              name="about_me"
              value={editProfileForm.about_me}
              onChange={updateEditProfileField}
              rows="3"
            />
          </label>

          <label>
            Avatar URL
            <input
              name="avatar_url"
              value={editProfileForm.avatar_url}
              onChange={updateEditProfileField}
            />
          </label>

          <button type="submit" disabled={loading || !currentUser}>
            Save Profile
          </button>
        </form>
      </section>

      <section className="current-user-card">
        <form className="panel" onSubmit={handleViewProfile}>
          <h2>View Profile</h2>

          <label>
            User ID
            <input
              value={viewUserID}
              onChange={(event) => setViewUserID(event.target.value)}
              placeholder="e.g. 1"
            />
          </label>

          <button type="submit" disabled={loading || !currentUser}>
            Load Profile
          </button>
        </form>

        <h3>Viewed Profile</h3>
        {viewedProfile ? (
          <>
            <p>
              Profile: {viewedProfile.is_private ? "Private" : "Public"} | Access:{" "}
              {viewedProfile.can_view_private ? "Full" : "Restricted"}
            </p>
            <pre>{JSON.stringify(viewedProfile, null, 2)}</pre>
          </>
        ) : (
          <p>No viewed profile yet.</p>
        )}
      </section>

      <section className="forms-grid">
        <form className="panel" onSubmit={handleRegister}>
          <h2>Register</h2>

          <label>
            Email
            <input
              name="email"
              type="email"
              value={registerForm.email}
              onChange={updateRegisterField}
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={registerForm.password}
              onChange={updateRegisterField}
              required
            />
          </label>

          <label>
            First Name
            <input
              name="first_name"
              value={registerForm.first_name}
              onChange={updateRegisterField}
              required
            />
          </label>

          <label>
            Last Name
            <input
              name="last_name"
              value={registerForm.last_name}
              onChange={updateRegisterField}
              required
            />
          </label>

          <label>
            Date Of Birth
            <input
              name="date_of_birth"
              type="date"
              value={registerForm.date_of_birth}
              onChange={updateRegisterField}
              required
            />
          </label>

          <label>
            Avatar URL
            <input
              name="avatar_url"
              value={registerForm.avatar_url}
              onChange={updateRegisterField}
            />
          </label>

          <label>
            Nickname
            <input
              name="nickname"
              value={registerForm.nickname}
              onChange={updateRegisterField}
            />
          </label>

          <label>
            About Me
            <textarea
              name="about_me"
              value={registerForm.about_me}
              onChange={updateRegisterField}
              rows="4"
            />
          </label>

          <label className="checkbox-row">
            <input
              name="is_private"
              type="checkbox"
              checked={registerForm.is_private}
              onChange={updateRegisterField}
            />
            Private profile
          </label>

          <button type="submit" disabled={loading}>
            Register
          </button>
        </form>

        <form className="panel" onSubmit={handleLogin}>
          <h2>Login</h2>

          <label>
            Email or Nickname
            <input
              name="login"
              value={loginForm.login}
              onChange={updateLoginField}
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={loginForm.password}
              onChange={updateLoginField}
              required
            />
          </label>

          <button type="submit" disabled={loading}>
            Login
          </button>

          <div className="help-box">
            <strong>Quick flow</strong>
            <p>1. Register a user.</p>
            <p>2. Log in with email or nickname.</p>
            <p>3. Click refresh to test the session cookie.</p>
            <p>4. Logout and confirm `/auth/me` stops working.</p>
          </div>
        </form>
      </section>
    </main>
  );
}
