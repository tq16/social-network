import { GroupDetailsPage } from "./GroupDetailsPage";
import { BackButton } from "../components/common/BackButton";

export function GroupSpacePage({
  groupID,
  currentUser,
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
  groupJoinRequests,
  loading,
  onBack,
  onGroupEventChange,
  onGroupPostChange,
  onGroupPostCommentDraftChange,
  onGroupChatChange,
  onGroupInviteLoginChange,
  onInviteUser,
  onCreateEvent,
  onCreateGroupPost,
  onDeleteGroupPost,
  onToggleGroupPostComments,
  onCreateGroupPostComment,
  onRespondEvent,
  onSendGroupChat,
  onJoinRequestDecision,
  onRequestJoin,
}) {
  if (!selectedGroup || Number(selectedGroup.id) !== Number(groupID)) {
    return (
      <section className="group-space-shell">
        <article className="groups-empty-card">
          <h3>Loading group...</h3>
          <p className="muted">Opening the group space.</p>
        </article>
      </section>
    );
  }

  if (!selectedGroup.is_member) {
    return (
      <section className="group-space-shell">
        <BackButton onClick={onBack}>Back to Groups</BackButton>
        <article className="groups-empty-card">
          <h3>Group preview</h3>
          <p className="muted">This group is not available as a full space until you are a member.</p>
        </article>
      </section>
    );
  }

  return (
    <section className="group-space-shell">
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
        onClose={onBack}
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
        variant="page"
      />
    </section>
  );
}
