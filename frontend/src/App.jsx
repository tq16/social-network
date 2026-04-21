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

function getCurrentPath() {
  return window.location.pathname || "/";
}

export default function App() {
  const [path, setPath] = useState(getCurrentPath);
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [status, setStatus] = useState("Checking current session...");
  const [loading, setLoading] = useState(false);
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [followTargetID, setFollowTargetID] = useState("");
  const [inspectUserID, setInspectUserID] = useState("");
  const [pendingRequests, setPendingRequests] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);

  useEffect(() => {
    const onPopState = () => {
      setPath(getCurrentPath());
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (!sessionReady) {
      return;
    }

    if (currentUser && (path === "/login" || path === "/register")) {
      navigate("/", true);
      return;
    }

    if (!currentUser && path === "/") {
      navigate("/login", true);
    }
  }, [currentUser, path, sessionReady]);

  async function request(pathname, options = {}) {
    const response = await fetch(pathname, {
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

  async function bootstrapSession() {
    try {
      const data = await request("/auth/me");
      setCurrentUser(data.user);
      setStatus("Session restored successfully.");
    } catch {
      setCurrentUser(null);
      setStatus("No active session.");
    } finally {
      setSessionReady(true);
    }
  }

  function navigate(nextPath, replace = false) {
    const action = replace ? "replaceState" : "pushState";
    window.history[action]({}, "", nextPath);
    setPath(nextPath);
  }

  async function handleRegister(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const data = await request("/auth/register", {
        method: "POST",
        body: registerForm,
      });

      setStatus(data.message || "User registered successfully.");
      setRegisterForm(initialRegisterForm);
      navigate("/login");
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
      navigate("/", true);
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
      navigate("/login", true);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefreshMe() {
    setLoading(true);

    try {
      const data = await request("/auth/me");
      setCurrentUser(data.user);
      setStatus("Session is active.");
    } catch (error) {
      setCurrentUser(null);
      setStatus(error.message);
      navigate("/login", true);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendFollow(event) {
    event.preventDefault();
    if (!followTargetID) {
      setStatus("Enter a user ID first.");
      return;
    }

    setLoading(true);
    try {
      const data = await request(`/follow/${followTargetID}`, { method: "POST" });
      setStatus(data.message || "Follow action completed.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUnfollow(event) {
    event.preventDefault();
    if (!followTargetID) {
      setStatus("Enter a user ID first.");
      return;
    }

    setLoading(true);
    try {
      const data = await request(`/follow/${followTargetID}`, { method: "DELETE" });
      setStatus(data.message || "Unfollowed successfully.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadRequests() {
    setLoading(true);
    try {
      const data = await request("/follow-requests");
      setPendingRequests(data.requests || []);
      setStatus("Loaded pending follow requests.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestDecision(requestID, action) {
    setLoading(true);
    try {
      const data = await request(`/follow-requests/${requestID}/${action}`, {
        method: "POST",
      });
      setStatus(data.message || `Request ${action}ed.`);
      await handleLoadRequestsAfterDecision();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadFollowers(event) {
    event.preventDefault();
    if (!inspectUserID) {
      setStatus("Enter a user ID to inspect first.");
      return;
    }

    setLoading(true);
    try {
      const data = await request(`/users/${inspectUserID}/followers`);
      setFollowers(data.followers || []);
      setStatus("Loaded followers list.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadFollowing(event) {
    event.preventDefault();
    if (!inspectUserID) {
      setStatus("Enter a user ID to inspect first.");
      return;
    }

    setLoading(true);
    try {
      const data = await request(`/users/${inspectUserID}/following`);
      setFollowing(data.following || []);
      setStatus("Loaded following list.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadRequestsAfterDecision() {
    const data = await request("/follow-requests");
    setPendingRequests(data.requests || []);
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

  if (!sessionReady) {
    return (
      <main className="shell">
        <section className="loading-card">
          <p className="eyebrow">Social Network SPA</p>
          <h1>Loading session...</h1>
          <p>{status}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Social Network SPA</p>
          <h1>Simple auth pages with session cookies</h1>
        </div>

        <nav className="nav-links">
          <button
            className={path === "/" ? "nav-button active" : "nav-button"}
            onClick={() => navigate("/")}
            type="button"
          >
            Home
          </button>
          <button
            className={path === "/login" ? "nav-button active" : "nav-button"}
            onClick={() => navigate("/login")}
            type="button"
          >
            Login
          </button>
          <button
            className={path === "/register" ? "nav-button active" : "nav-button"}
            onClick={() => navigate("/register")}
            type="button"
          >
            Register
          </button>
        </nav>
      </header>

      <section className="status-banner">
        <strong>Status:</strong> {status}
      </section>

      {path === "/register" ? (
        <RegisterPage
          form={registerForm}
          loading={loading}
          onChange={updateRegisterField}
          onSubmit={handleRegister}
          onGoLogin={() => navigate("/login")}
        />
      ) : null}

      {path === "/login" ? (
        <LoginPage
          form={loginForm}
          loading={loading}
          onChange={updateLoginField}
          onSubmit={handleLogin}
          onGoRegister={() => navigate("/register")}
        />
      ) : null}

      {path === "/" ? (
        <HomePage
          currentUser={currentUser}
          followTargetID={followTargetID}
          inspectUserID={inspectUserID}
          pendingRequests={pendingRequests}
          followers={followers}
          following={following}
          loading={loading}
          onFollowTargetChange={setFollowTargetID}
          onInspectUserChange={setInspectUserID}
          onRefreshMe={handleRefreshMe}
          onLogout={handleLogout}
          onSendFollow={handleSendFollow}
          onUnfollow={handleUnfollow}
          onLoadRequests={handleLoadRequests}
          onRequestDecision={handleRequestDecision}
          onLoadFollowers={handleLoadFollowers}
          onLoadFollowing={handleLoadFollowing}
          onGoLogin={() => navigate("/login")}
          onGoRegister={() => navigate("/register")}
        />
      ) : null}
    </main>
  );
}

function RegisterPage({ form, loading, onChange, onSubmit, onGoLogin }) {
  return (
    <section className="content-grid">
      <article className="panel intro-panel">
        <h2>Create account</h2>
        <p>
          This page calls your Go backend at <code>/auth/register</code>. After a successful
          register, it sends you to the login page like a normal SPA flow.
        </p>
        <button type="button" onClick={onGoLogin}>
          Already have an account?
        </button>
      </article>

      <form className="panel form-panel" onSubmit={onSubmit}>
        <h2>Register</h2>

        <div className="two-col">
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={onChange} required />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              required
            />
          </label>
        </div>

        <div className="two-col">
          <label>
            First Name
            <input name="first_name" value={form.first_name} onChange={onChange} required />
          </label>

          <label>
            Last Name
            <input name="last_name" value={form.last_name} onChange={onChange} required />
          </label>
        </div>

        <label>
          Date Of Birth
          <input
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={onChange}
            required
          />
        </label>

        <div className="two-col">
          <label>
            Avatar URL
            <input name="avatar_url" value={form.avatar_url} onChange={onChange} />
          </label>

          <label>
            Nickname
            <input name="nickname" value={form.nickname} onChange={onChange} />
          </label>
        </div>

        <label>
          About Me
          <textarea name="about_me" value={form.about_me} onChange={onChange} rows="4" />
        </label>

        <label className="checkbox-row">
          <input
            name="is_private"
            type="checkbox"
            checked={form.is_private}
            onChange={onChange}
          />
          Private profile
        </label>

        <button type="submit" disabled={loading}>
          Register
        </button>
      </form>
    </section>
  );
}

function LoginPage({ form, loading, onChange, onSubmit, onGoRegister }) {
  return (
    <section className="center-wrap">
      <form className="panel auth-card" onSubmit={onSubmit}>
        <h2>Login</h2>
        <p className="muted">
          This page calls <code>/auth/login</code>, then redirects to <code>/</code> without
          reloading the page.
        </p>

        <label>
          Email or Nickname
          <input name="login" value={form.login} onChange={onChange} required />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          Login
        </button>

        <button className="secondary-button" type="button" onClick={onGoRegister}>
          Need an account?
        </button>
      </form>
    </section>
  );
}

function HomePage({
  currentUser,
  followTargetID,
  inspectUserID,
  pendingRequests,
  followers,
  following,
  loading,
  onFollowTargetChange,
  onInspectUserChange,
  onRefreshMe,
  onLogout,
  onSendFollow,
  onUnfollow,
  onLoadRequests,
  onRequestDecision,
  onLoadFollowers,
  onLoadFollowing,
  onGoLogin,
  onGoRegister,
}) {
  if (!currentUser) {
    return (
      <section className="center-wrap">
        <article className="panel auth-card">
          <h2>Welcome</h2>
          <p className="muted">
            This is the protected home page. If there is no active session, the SPA sends you
            back to login.
          </p>
          <div className="stack-actions">
            <button type="button" onClick={onGoLogin}>
              Go to login
            </button>
            <button className="secondary-button" type="button" onClick={onGoRegister}>
              Go to register
            </button>
          </div>
        </article>
      </section>
    );
  }

  return (
    <section className="content-grid">
      <article className="panel hero-panel">
        <p className="eyebrow">Homepage</p>
        <h2>Welcome back, {currentUser.first_name}.</h2>
        <p>
          Your SPA is now doing the normal auth pattern: check session on load, show protected
          content on success, and keep navigation client-side.
        </p>
        <div className="status-actions">
          <button type="button" onClick={onRefreshMe} disabled={loading}>
            Refresh /auth/me
          </button>
          <button type="button" onClick={onLogout} disabled={loading}>
            Logout
          </button>
        </div>
      </article>

      <article className="panel">
        <h2>Current User</h2>
        <pre>{JSON.stringify(currentUser, null, 2)}</pre>
      </article>

      <article className="panel">
        <h2>Follow Tester</h2>
        <form className="inline-form" onSubmit={onSendFollow}>
          <label>
            Target User ID
            <input
              type="number"
              value={followTargetID}
              onChange={(event) => onFollowTargetChange(event.target.value)}
              placeholder="example: 2"
            />
          </label>
          <div className="status-actions">
            <button type="submit" disabled={loading}>
              Send Follow
            </button>
            <button type="button" className="secondary-button" onClick={onUnfollow} disabled={loading}>
              Unfollow
            </button>
          </div>
        </form>
      </article>

      <article className="panel">
        <h2>Pending Requests</h2>
        <div className="status-actions">
          <button type="button" onClick={onLoadRequests} disabled={loading}>
            Load Pending Requests
          </button>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="muted">No pending requests loaded yet.</p>
        ) : (
          <div className="item-list">
            {pendingRequests.map((request) => (
              <div key={request.id} className="request-card">
                <p>
                  Request #{request.id} from user {request.requester_id}
                </p>
                <div className="status-actions">
                  <button
                    type="button"
                    onClick={() => onRequestDecision(request.id, "accept")}
                    disabled={loading}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => onRequestDecision(request.id, "reject")}
                    disabled={loading}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>

      <article className="panel">
        <h2>Followers And Following</h2>
        <form className="inline-form" onSubmit={onLoadFollowers}>
          <label>
            Inspect User ID
            <input
              type="number"
              value={inspectUserID}
              onChange={(event) => onInspectUserChange(event.target.value)}
              placeholder="example: 1"
            />
          </label>
          <div className="status-actions">
            <button type="submit" disabled={loading}>
              Load Followers
            </button>
            <button type="button" className="secondary-button" onClick={onLoadFollowing} disabled={loading}>
              Load Following
            </button>
          </div>
        </form>
        <div className="list-grid">
          <div>
            <h3>Followers</h3>
            {followers.length === 0 ? (
              <p className="muted">No followers loaded.</p>
            ) : (
              <ul className="feature-list">
                {followers.map((user) => (
                  <li key={`follower-${user.id}`}>
                    {user.id} - {user.nickname || user.email}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3>Following</h3>
            {following.length === 0 ? (
              <p className="muted">No following users loaded.</p>
            ) : (
              <ul className="feature-list">
                {following.map((user) => (
                  <li key={`following-${user.id}`}>
                    {user.id} - {user.nickname || user.email}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </article>

      <article className="panel">
        <h2>What this proves</h2>
        <ul className="feature-list">
          <li>Login and register are separate frontend pages.</li>
          <li>Home is protected by the existing session cookie.</li>
          <li>The app changes views without full page reloads.</li>
          <li>Your Go backend stays responsible for auth and sessions.</li>
          <li>You can now test follow requests from the SPA too.</li>
        </ul>
      </article>
    </section>
  );
}
