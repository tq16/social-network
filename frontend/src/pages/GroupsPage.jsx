// Groups hub: modern community index, discover cards, selected group modal.
import { GroupCard } from "../components/groups/GroupCard";
import { GroupDetailsPage } from "./GroupDetailsPage";

export function GroupsPage({
  currentUser,
  groups,
  myGroups,
  groupInvitations,
  groupJoinRequests,
  selectedGroup,
  selectedGroupMembers,
  selectedGroupEvents,
  selectedGroupPosts,
  groupPostCommentsByPost,
  groupPostOpenComments,
  groupPostCommentDrafts,
  groupPostCommentLoading,
  groupMessages,
  groupEventForm,
  groupPostForm,
  groupChatForm,
  groupInviteLogin,
  loading,
  onGroupEventChange,
  onGroupPostChange,
  onGroupPostCommentDraftChange,
  onGroupChatChange,
  onGroupInviteLoginChange,
  onCloseGroup,
  onOpenGroup,
  onRequestJoin,
  onInviteUser,
  onInvitationDecision,
  onJoinRequestDecision,
  onCreateEvent,
  onCreateGroupPost,
  onDeleteGroupPost,
  onToggleGroupPostComments,
  onCreateGroupPostComment,
  onRespondEvent,
  onSendGroupChat,
}) {
  return (
    <section className="groups-page-shell">
      <header className="groups-hero">
        <div className="groups-hero-copy">
          <p className="eyebrow">Communities</p>
          <h1>Groups</h1>
          <p>Create, manage, and grow your communities.</p>
        </div>
        <div className="groups-stats">
          <span>
            <strong>{myGroups.length}</strong>
            Joined Groups
          </span>
          <span>
            <strong>{groupInvitations.length}</strong>
            Invites
          </span>
          <span>
            <strong>{groupJoinRequests.length}</strong>
            Open Requests
          </span>
        </div>
      </header>

      <section className="groups-section">
        <div className="groups-section-head">
          <div>
            <p className="eyebrow">Browse</p>
            <h2>Discover Groups</h2>
          </div>
        </div>
        <div className="group-grid groups-card-grid">
          {groups.length === 0 ? (
            <article className="groups-empty-card">
              <h3>No groups yet.</h3>
              <p className="muted">Create the first community space.</p>
            </article>
          ) : (
            groups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                loading={loading}
                onOpenGroup={onOpenGroup}
                onRequestJoin={onRequestJoin}
              />
            ))
          )}
        </div>
      </section>

      <section className="groups-section">
        <div className="groups-section-head">
          <div>
            <p className="eyebrow">Member spaces</p>
            <h2>Your Groups</h2>
          </div>
        </div>
        <div className="group-grid groups-card-grid">
          {myGroups.length === 0 ? (
            <article className="groups-empty-card">
              <h3>No groups joined yet.</h3>
              <p className="muted">Create a group or discover existing communities to join.</p>
            </article>
          ) : (
            myGroups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                loading={loading}
                onOpenGroup={onOpenGroup}
                onRequestJoin={onRequestJoin}
              />
            ))
          )}
        </div>
      </section>

      {groupInvitations.length > 0 || groupJoinRequests.length > 0 ? (
        <section className="groups-work-grid">
          {groupInvitations.length > 0 ? (
            <article className="groups-panel-card">
              <div className="groups-section-head">
                <div>
                  <p className="eyebrow">Invitations</p>
                  <h2>Invites</h2>
                </div>
              </div>
              <div className="request-list">
                {groupInvitations.map((invitation) => (
                  <div className="mini-request" key={invitation.id}>
                    <p>{invitation.inviter_name} invited you to {invitation.group_title}.</p>
                    <div className="button-row">
                      <button className="primary-button" type="button" onClick={() => onInvitationDecision(invitation.id, "accept")} disabled={loading}>Accept</button>
                      <button className="ghost-button" type="button" onClick={() => onInvitationDecision(invitation.id, "reject")} disabled={loading}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ) : null}

          {groupJoinRequests.length > 0 ? (
            <article className="groups-panel-card">
              <div className="groups-section-head">
                <div>
                  <p className="eyebrow">Owner tools</p>
                  <h2>Requests</h2>
                </div>
              </div>
              <div className="request-list">
                {groupJoinRequests.map((request) => (
                  <div className="mini-request" key={request.id}>
                    <p>{request.requester_name} wants to join {request.group_title}.</p>
                    <div className="button-row">
                      <button className="primary-button" type="button" onClick={() => onJoinRequestDecision(request.id, "accept")} disabled={loading}>Accept</button>
                      <button className="ghost-button" type="button" onClick={() => onJoinRequestDecision(request.id, "reject")} disabled={loading}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ) : null}
        </section>
      ) : null}

      {selectedGroup && !selectedGroup.is_member ? (
        <GroupDetailsPage
          currentUser={currentUser}
          selectedGroup={selectedGroup}
          selectedGroupMembers={selectedGroupMembers}
          selectedGroupEvents={selectedGroupEvents}
          selectedGroupPosts={selectedGroupPosts}
          groupPostCommentsByPost={groupPostCommentsByPost}
          groupPostOpenComments={groupPostOpenComments}
          groupPostCommentDrafts={groupPostCommentDrafts}
          groupPostCommentLoading={groupPostCommentLoading}
          groupMessages={groupMessages}
          groupEventForm={groupEventForm}
          groupPostForm={groupPostForm}
          groupChatForm={groupChatForm}
          groupInviteLogin={groupInviteLogin}
          groupJoinRequests={groupJoinRequests}
          loading={loading}
          onClose={onCloseGroup}
          onGroupEventChange={onGroupEventChange}
          onGroupPostChange={onGroupPostChange}
          onGroupPostCommentDraftChange={onGroupPostCommentDraftChange}
          onGroupChatChange={onGroupChatChange}
          onGroupInviteLoginChange={onGroupInviteLoginChange}
          onInviteUser={onInviteUser}
          onCreateEvent={onCreateEvent}
          onCreateGroupPost={onCreateGroupPost}
          onDeleteGroupPost={onDeleteGroupPost}
          onToggleGroupPostComments={onToggleGroupPostComments}
          onCreateGroupPostComment={onCreateGroupPostComment}
          onRespondEvent={onRespondEvent}
          onSendGroupChat={onSendGroupChat}
          onJoinRequestDecision={onJoinRequestDecision}
          onRequestJoin={onRequestJoin}
        />
      ) : null}
    </section>
  );
}
