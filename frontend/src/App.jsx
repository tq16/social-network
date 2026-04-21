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

const initialPostForm = {
  content: "",
  image_url: "",
  privacy: "public",
};

function getCurrentPath() {
  return window.location.pathname || "/";
}

function displayName(user) {
  if (!user) {
    return "Guest";
  }
  return user.nickname || `${user.first_name} ${user.last_name}`;
}

function initials(user) {
  if (!user) {
    return "?";
  }
  return `${user.first_name?.[0] || ""}${user.last_name?.[0] || ""}`.toUpperCase() || "?";
}

export default function App() {
  const [path, setPath] = useState(getCurrentPath);
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [status, setStatus] = useState("Checking current session...");
  const [loading, setLoading] = useState(false);
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [postForm, setPostForm] = useState(initialPostForm);
  const [feed, setFeed] = useState([]);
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

  useEffect(() => {
    if (currentUser) {
      void loadFeed();
    } else {
      setFeed([]);
    }
  }, [currentUser]);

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
      throw new Error(data?.error || text || `Request failed with status ${response.status}`);
    }

    return data;
  }

  async function bootstrapSession() {
    try {
      const data = await request("/auth/me");
      setCurrentUser(data.user);
      setStatus("Session restored.");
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

  async function loadFeed() {
    try {
      const data = await request("/feed");
      setFeed(Array.isArray(data) ? data : []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleCreatePost(event) {
    event.preventDefault();
    if (!postForm.content.trim()) {
      setStatus("Post content is required.");
      return;
    }

    setLoading(true);
    try {
      await request("/posts", {
        method: "POST",
        body: {
          content: postForm.content,
          image_url: postForm.image_url.trim() || undefined,
          privacy: postForm.privacy,
        },
      });
      setPostForm(initialPostForm);
      setStatus("Post created.");
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeletePost(postID) {
    setLoading(true);
    try {
      await request(`/posts/${postID}`, { method: "DELETE" });
      setStatus("Post deleted.");
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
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
      await loadFeed();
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
      await loadFeed();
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

  function updatePostField(event) {
    const { name, value } = event.target;
    setPostForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  if (!sessionReady) {
    return (
      <main className="auth-shell">
        <section className="auth-card loading-card">
          <p className="eyebrow">Social Network</p>
          <h1>Loading your session</h1>
          <p>{status}</p>
        </section>
      </main>
    );
  }

  return (
    <main className={currentUser ? "app-shell" : "auth-shell"}>
      {currentUser ? (
        <header className="app-header">
          <button className="brand" type="button" onClick={() => navigate("/")}>
            <span className="brand-mark">SN</span>
            <span>Social Network</span>
          </button>
          <nav className="top-nav">
            <button className="top-nav-item active" type="button" onClick={() => navigate("/")}>
              Home
            </button>
            <button className="top-nav-item" type="button" onClick={handleRefreshMe}>
              Check Session
            </button>
          </nav>
          <div className="header-profile">
            <span className="avatar small">{initials(currentUser)}</span>
            <span>{displayName(currentUser)}</span>
            <button className="ghost-button" onClick={handleLogout} disabled={loading} type="button">
              Logout
            </button>
          </div>
        </header>
      ) : null}

      {!currentUser ? (
        <>
          <section className="auth-hero">
            <p className="eyebrow">Student Social Network</p>
            <h1>Test auth like a real app.</h1>
            <p>
              Register, log in, and keep your session with cookies while the Go backend handles
              the important work.
            </p>
          </section>

          <section className="auth-panel">
            <div className="auth-tabs">
              <button
                className={path === "/login" ? "auth-tab active" : "auth-tab"}
                type="button"
                onClick={() => navigate("/login")}
              >
                Login
              </button>
              <button
                className={path === "/register" ? "auth-tab active" : "auth-tab"}
                type="button"
                onClick={() => navigate("/register")}
              >
                Register
              </button>
            </div>

            <StatusPill status={status} />

            {path === "/register" ? (
              <RegisterPage
                form={registerForm}
                loading={loading}
                onChange={updateRegisterField}
                onSubmit={handleRegister}
                onGoLogin={() => navigate("/login")}
              />
            ) : (
              <LoginPage
                form={loginForm}
                loading={loading}
                onChange={updateLoginField}
                onSubmit={handleLogin}
                onGoRegister={() => navigate("/register")}
              />
            )}
          </section>
        </>
      ) : (
        <HomePage
          currentUser={currentUser}
          status={status}
          postForm={postForm}
          feed={feed}
          followTargetID={followTargetID}
          inspectUserID={inspectUserID}
          pendingRequests={pendingRequests}
          followers={followers}
          following={following}
          loading={loading}
          onPostChange={updatePostField}
          onCreatePost={handleCreatePost}
          onDeletePost={handleDeletePost}
          onLoadFeed={loadFeed}
          onFollowTargetChange={setFollowTargetID}
          onInspectUserChange={setInspectUserID}
          onSendFollow={handleSendFollow}
          onUnfollow={handleUnfollow}
          onLoadRequests={handleLoadRequests}
          onRequestDecision={handleRequestDecision}
          onLoadFollowers={handleLoadFollowers}
          onLoadFollowing={handleLoadFollowing}
        />
      )}
    </main>
  );
}

function StatusPill({ status }) {
  return (
    <div className="status-pill">
      <span className="status-dot" />
      <span>{status}</span>
    </div>
  );
}

function RegisterPage({ form, loading, onChange, onSubmit, onGoLogin }) {
  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <div>
        <h2>Create account</h2>
        <p>Use the same fields required by the project subject.</p>
      </div>

      <div className="form-grid">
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

        <label>
          First Name
          <input name="first_name" value={form.first_name} onChange={onChange} required />
        </label>

        <label>
          Last Name
          <input name="last_name" value={form.last_name} onChange={onChange} required />
        </label>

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

        <label>
          Nickname
          <input name="nickname" value={form.nickname} onChange={onChange} />
        </label>
      </div>

      <label>
        Avatar URL
        <input name="avatar_url" value={form.avatar_url} onChange={onChange} />
      </label>

      <label>
        About Me
        <textarea name="about_me" value={form.about_me} onChange={onChange} rows="3" />
      </label>

      <label className="switch-row">
        <input
          name="is_private"
          type="checkbox"
          checked={form.is_private}
          onChange={onChange}
        />
        <span>Private profile</span>
      </label>

      <button type="submit" disabled={loading}>
        Create Account
      </button>
      <button className="text-button" type="button" onClick={onGoLogin}>
        Already have an account? Login
      </button>
    </form>
  );
}

function LoginPage({ form, loading, onChange, onSubmit, onGoRegister }) {
  return (
    <form className="auth-form compact" onSubmit={onSubmit}>
      <div>
        <h2>Welcome back</h2>
        <p>Log in with email or nickname. The backend creates your session cookie.</p>
      </div>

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
      <button className="text-button" type="button" onClick={onGoRegister}>
        Need an account? Register
      </button>
    </form>
  );
}

function HomePage({
  currentUser,
  status,
  postForm,
  feed,
  followTargetID,
  inspectUserID,
  pendingRequests,
  followers,
  following,
  loading,
  onPostChange,
  onCreatePost,
  onDeletePost,
  onLoadFeed,
  onFollowTargetChange,
  onInspectUserChange,
  onSendFollow,
  onUnfollow,
  onLoadRequests,
  onRequestDecision,
  onLoadFollowers,
  onLoadFollowing,
}) {
  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard user={currentUser} />
        <div className="side-card">
          <h3>Quick Stats</h3>
          <div className="stats-grid">
            <span>
              <strong>{followers.length}</strong>
              Followers loaded
            </span>
            <span>
              <strong>{following.length}</strong>
              Following loaded
            </span>
          </div>
        </div>
      </aside>

      <section className="feed-column">
        <StatusPill status={status} />
        <PostComposer
          user={currentUser}
          form={postForm}
          loading={loading}
          onChange={onPostChange}
          onSubmit={onCreatePost}
        />
        <div className="feed-header">
          <div>
            <p className="eyebrow">Timeline</p>
            <h2>Latest posts</h2>
          </div>
          <button className="ghost-button" onClick={onLoadFeed} disabled={loading} type="button">
            Refresh Feed
          </button>
        </div>
        <FeedList posts={feed} currentUser={currentUser} onDeletePost={onDeletePost} loading={loading} />
      </section>

      <aside className="right-rail">
        <FollowPanel
          followTargetID={followTargetID}
          inspectUserID={inspectUserID}
          pendingRequests={pendingRequests}
          followers={followers}
          following={following}
          loading={loading}
          onFollowTargetChange={onFollowTargetChange}
          onInspectUserChange={onInspectUserChange}
          onSendFollow={onSendFollow}
          onUnfollow={onUnfollow}
          onLoadRequests={onLoadRequests}
          onRequestDecision={onRequestDecision}
          onLoadFollowers={onLoadFollowers}
          onLoadFollowing={onLoadFollowing}
        />
      </aside>
    </section>
  );
}

function ProfileCard({ user }) {
  return (
    <article className="profile-card">
      <div className="cover" />
      <div className="profile-body">
        <span className="avatar profile-avatar">{initials(user)}</span>
        <h2>{displayName(user)}</h2>
        <p>{user.about_me || "No bio yet."}</p>
        <dl className="profile-meta">
          <div>
            <dt>User ID</dt>
            <dd>{user.id}</dd>
          </div>
          <div>
            <dt>Profile</dt>
            <dd>{user.is_private ? "Private" : "Public"}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

function PostComposer({ user, form, loading, onChange, onSubmit }) {
  return (
    <form className="composer-card" onSubmit={onSubmit}>
      <div className="composer-top">
        <span className="avatar">{initials(user)}</span>
        <textarea
          name="content"
          value={form.content}
          onChange={onChange}
          rows="3"
          placeholder={`What is happening, ${user.first_name}?`}
        />
      </div>
      <div className="composer-tools">
        <input
          name="image_url"
          value={form.image_url}
          onChange={onChange}
          placeholder="Optional image URL"
        />
        <select name="privacy" value={form.privacy} onChange={onChange}>
          <option value="public">Public</option>
          <option value="followers">Followers only</option>
          <option value="private">Private</option>
        </select>
        <button type="submit" disabled={loading}>
          Post
        </button>
      </div>
    </form>
  );
}

function FeedList({ posts, currentUser, onDeletePost, loading }) {
  if (!posts.length) {
    return (
      <article className="empty-feed">
        <h3>No posts yet</h3>
        <p>Create a post or follow someone with public/followers posts to test the feed.</p>
      </article>
    );
  }

  return (
    <div className="feed-list">
      {posts.map((post) => (
        <article className="post-card" key={post.id}>
          <header className="post-header">
            <span className="avatar small">U{post.user_id}</span>
            <div>
              <strong>User #{post.user_id}</strong>
              <p>{post.created_at} - {post.privacy}</p>
            </div>
          </header>
          <p className="post-content">{post.content}</p>
          {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
          <footer className="post-footer">
            <span>Post #{post.id}</span>
            {post.user_id === currentUser.id ? (
              <button
                className="text-button danger"
                type="button"
                onClick={() => onDeletePost(post.id)}
                disabled={loading}
              >
                Delete
              </button>
            ) : null}
          </footer>
        </article>
      ))}
    </div>
  );
}

function FollowPanel({
  followTargetID,
  inspectUserID,
  pendingRequests,
  followers,
  following,
  loading,
  onFollowTargetChange,
  onInspectUserChange,
  onSendFollow,
  onUnfollow,
  onLoadRequests,
  onRequestDecision,
  onLoadFollowers,
  onLoadFollowing,
}) {
  return (
    <div className="tools-stack">
      <article className="side-card">
        <h3>Follow someone</h3>
        <form className="tool-form" onSubmit={onSendFollow}>
          <input
            type="number"
            value={followTargetID}
            onChange={(event) => onFollowTargetChange(event.target.value)}
            placeholder="Target user ID"
          />
          <div className="button-row">
            <button type="submit" disabled={loading}>Follow</button>
            <button className="ghost-button" type="button" onClick={onUnfollow} disabled={loading}>
              Unfollow
            </button>
          </div>
        </form>
      </article>

      <article className="side-card">
        <div className="card-title-row">
          <h3>Requests</h3>
          <button className="text-button" type="button" onClick={onLoadRequests} disabled={loading}>
            Load
          </button>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="muted">No pending requests loaded.</p>
        ) : (
          <div className="request-list">
            {pendingRequests.map((request) => (
              <div className="mini-request" key={request.id}>
                <p>User #{request.requester_id} wants to follow you.</p>
                <div className="button-row">
                  <button
                    type="button"
                    onClick={() => onRequestDecision(request.id, "accept")}
                    disabled={loading}
                  >
                    Accept
                  </button>
                  <button
                    className="ghost-button"
                    type="button"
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

      <article className="side-card">
        <h3>Inspect network</h3>
        <form className="tool-form" onSubmit={onLoadFollowers}>
          <input
            type="number"
            value={inspectUserID}
            onChange={(event) => onInspectUserChange(event.target.value)}
            placeholder="User ID"
          />
          <div className="button-row">
            <button type="submit" disabled={loading}>Followers</button>
            <button className="ghost-button" type="button" onClick={onLoadFollowing} disabled={loading}>
              Following
            </button>
          </div>
        </form>
        <MiniUserList title="Followers" users={followers} />
        <MiniUserList title="Following" users={following} />
      </article>
    </div>
  );
}

function MiniUserList({ title, users }) {
  return (
    <div className="mini-list">
      <h4>{title}</h4>
      {users.length === 0 ? (
        <p className="muted">Nothing loaded.</p>
      ) : (
        users.map((user) => (
          <div className="mini-user" key={`${title}-${user.id}`}>
            <span className="avatar tiny">{String(user.first_name?.[0] || "U").toUpperCase()}</span>
            <span>#{user.id} {user.nickname || user.email}</span>
          </div>
        ))
      )}
    </div>
  );
}
