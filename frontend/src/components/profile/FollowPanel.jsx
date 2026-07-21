// Home right-rail "Connections" card: search users, pending follow requests,
// friends/following, and discoverable users.
import { Avatar } from "../common/Avatar";
import { FollowRequestSummary } from "./FollowRequestSummary";
import { userLabel } from "../../utils/helpers.jsx";

export function FollowPanel({
  currentUser,
  followTargetLogin,
  pendingRequests = [],
  myFollowing = [],
  allUsers = [],
  loading,
  onFollowTargetChange,
  onFindProfile,
  onRequestDecision,
  onFollowUser,
  onOpenProfile,
}) {
  const searchTerm = followTargetLogin.trim().toLowerCase();
  const followingIDs = new Set(myFollowing.map((user) => Number(user.id)));
  const currentUserID = Number(currentUser?.id);
  const matchesSearch = (user) => {
    if (!searchTerm) {
      return true;
    }
    return [user.nickname, user.first_name, user.last_name, user.email, userLabel(user)]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(searchTerm));
  };
  const friends = myFollowing.filter(matchesSearch);
  const otherUsers = allUsers.filter((user) => {
    const userID = Number(user.id);
    return userID !== currentUserID && !followingIDs.has(userID) && matchesSearch(user);
  });

  return (
    <div className="tools-stack">
      <article className="side-card people-card">
        <div>
          <p className="eyebrow">People</p>
          <h3>Connections</h3>
        </div>

        <section className="people-section">
          <h4>Search users</h4>
          <form className="tool-form" onSubmit={onFindProfile}>
            <input
              value={followTargetLogin}
              onChange={(event) => onFollowTargetChange(event.target.value)}
              placeholder="Username or email"
            />
            <div className="button-row">
              <button className="primary-button" type="submit" disabled={loading}>View profile</button>
            </div>
          </form>
        </section>

        <section className="people-section">
          <h4>Requests</h4>
          {pendingRequests.length === 0 ? (
            <p className="muted people-empty">No pending follow requests.</p>
          ) : (
            <div className="request-list">
              {pendingRequests.map((request) => (
                <div className="mini-request" key={request.id}>
                  <FollowRequestSummary request={request} />
                  <div className="button-row">
                    <button
                      className="primary-button"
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
        </section>

        <div className="people-scroll">
          <section className="people-section">
            <h4>Your Friends</h4>
            <PeopleList
              users={friends}
              emptyMessage={searchTerm ? "No matching friends." : "You are not following anyone yet."}
              actionLabel="View"
              loading={loading}
              onAction={(user) => onOpenProfile(user.id)}
            />
          </section>

          <section className="people-section">
            <h4>Other Users</h4>
            <PeopleList
              users={otherUsers}
              emptyMessage={searchTerm ? "No matching users." : "No other users yet."}
              actionLabel="Follow"
              loading={loading}
              onAction={(user) => onFollowUser(user.id)}
            />
          </section>
        </div>
      </article>
    </div>
  );
}

function PeopleList({ users, emptyMessage, actionLabel, loading, onAction }) {
  if (users.length === 0) {
    return <p className="muted people-empty">{emptyMessage}</p>;
  }

  return (
    <div className="mini-list">
      {users.map((user) => (
        <div className="mini-user people-user" key={user.id}>
          <Avatar user={user} className="tiny" />
          <span>{userLabel(user)}</span>
          <button className="text-button" type="button" onClick={() => onAction(user)} disabled={loading}>
            {actionLabel}
          </button>
        </div>
      ))}
    </div>
  );
}
