// Groups hub: profile rail + My Groups, create group, discover groups, the
// open group detail panel, and the invites/requests rail.
import { LeftRail } from "../components/layout/LeftRail";
import { PageHero } from "../components/common/PageHero";
import { GroupForm } from "../components/groups/GroupForm";
import { GroupCard } from "../components/groups/GroupCard";
import { GroupDetailsPage } from "./GroupDetailsPage";

export function GroupsPage({
  currentUser,
  myFollowers,
  myFollowing,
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
  groupForm,
  groupEventForm,
  groupPostForm,
  groupChatForm,
  groupInviteLogin,
  loading,
  onGroupFormChange,
  onGroupEventChange,
  onGroupPostChange,
  onGroupPostCommentDraftChange,
  onGroupChatChange,
  onGroupInviteLoginChange,
  onCreateGroup,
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
  onOpenFollowers,
  onOpenFollowing,
}) {
  const hasGroupSideWork = groupInvitations.length > 0 || groupJoinRequests.length > 0;

  return (
    <section className={hasGroupSideWork ? "social-layout" : "social-layout groups-layout-focused"}>
      <LeftRail
        currentUser={currentUser}
        followersCount={myFollowers.length}
        followingCount={myFollowing.length}
        onOpenFollowers={() => onOpenFollowers(currentUser.id)}
        onOpenFollowing={() => onOpenFollowing(currentUser.id)}
      >
        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Groups</p>
              <h2>My Groups</h2>
            </div>
          </div>
          <div className="mini-list">
            {myGroups.length === 0 ? (
              <p className="muted">No groups joined yet.</p>
            ) : (
              myGroups.map((group) => (
                <button key={group.id} className="group-list-item" type="button" onClick={() => onOpenGroup(group.id)}>
                  <strong>{group.title}</strong>
                  <span>{group.member_count} members</span>
                </button>
              ))
            )}
          </div>
        </article>
      </LeftRail>

      <section className="feed-column">
        <PageHero
          eyebrow="Groups"
          title={selectedGroup ? selectedGroup.title : "Build your circles"}
          subtitle={selectedGroup ? (selectedGroup.description || "Coordinate posts, events, and live chat in one shared room.") : "Create groups, manage invites, and open focused spaces for members."}
          stats={[
            { label: "Joined", value: myGroups.length },
            { label: "Invites", value: groupInvitations.length },
            { label: "Open requests", value: groupJoinRequests.length },
          ]}
        />

        <GroupForm form={groupForm} loading={loading} onChange={onGroupFormChange} onSubmit={onCreateGroup} />

        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Browse</p>
              <h2>Discover groups</h2>
            </div>
          </div>
          <div className="group-grid">
            {groups.length === 0 ? (
              <p className="muted">No groups yet.</p>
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
        </article>

        {selectedGroup ? (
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
          />
        ) : null}
      </section>

      {hasGroupSideWork ? (
        <aside className="right-rail">
          {groupInvitations.length > 0 ? (
            <article className="side-card">
              <div className="feed-header">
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
            <article className="side-card">
              <div className="feed-header">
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
        </aside>
      ) : null}
    </section>
  );
}
