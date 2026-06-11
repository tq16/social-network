// Followers / Following list for a given user.
import { Avatar } from "../components/common/Avatar";
import { userLabel } from "../utils/helpers.jsx";

export function ProfileListPage({ currentUser, title, users, loading, onBack, onOpenProfile }) {
  return (
    <section className="center-layout profile-list-page">
      <button className="text-button post-detail-back" type="button" onClick={onBack}>
        Back to profile
      </button>
      <article className="side-card">
        <div className="feed-header">
          <div>
            <p className="eyebrow">People</p>
            <h2>{title}</h2>
          </div>
        </div>
        <div className="profile-list">
          {loading ? <p className="muted">Loading...</p> : null}
          {!loading && users.length === 0 ? <p className="muted">No users yet.</p> : null}
          {users.map((user) => (
            <button className="profile-list-item" type="button" key={user.id} onClick={() => onOpenProfile(user.id)}>
              <Avatar user={user} className="small" />
              <span>
                <strong>{userLabel(user)}</strong>
                <small>{Number(user.id) === Number(currentUser.id) ? "You" : user.is_private ? "Private profile" : "Public profile"}</small>
              </span>
            </button>
          ))}
        </div>
      </article>
    </section>
  );
}
