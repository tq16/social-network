// Home right-rail "Connections" card: search users, pending follow requests,
// and the people you follow. Extracted verbatim from App.jsx.
import { MiniUserList } from "../common/MiniUserList";
import { FollowRequestSummary } from "./FollowRequestSummary";

export function FollowPanel({
  followTargetLogin,
  pendingRequests,
  myFollowing,
  loading,
  onFollowTargetChange,
  onFindProfile,
  onRequestDecision,
  onOpenProfile,
}) {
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
            <p className="muted">No pending follow requests.</p>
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

        <section className="people-section">
          <h4>Following</h4>
          <MiniUserList users={myFollowing} onSelectUser={(user) => onOpenProfile(user.id)} actionLabel="View" />
        </section>
      </article>
    </div>
  );
}
