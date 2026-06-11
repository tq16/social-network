// The selected-group detail panel: members, invite, posts + comments, events,
// group chat and (for the owner) pending join requests. Rendered inline inside
// GroupsPage when a group is open — same behavior as before, just extracted.
import { Avatar } from "../components/common/Avatar";
import { MessageBubble } from "../components/chat/MessageBubble";
import {
  commentAuthorLabel,
  commentAvatarUser,
  formatDate,
  postAuthorLabel,
  postAvatarUser,
} from "../utils/helpers";

export function GroupDetailsPage({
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
}) {
  const relevantJoinRequests = selectedGroup
    ? groupJoinRequests.filter((request) => Number(request.group_id) === Number(selectedGroup.id))
    : [];

  return (
    <article className="side-card">
      <div className="feed-header">
        <div>
          <p className="eyebrow">Selected Group</p>
          <h2>{selectedGroup.title}</h2>
        </div>
        <span className="group-badge">{selectedGroup.member_count} members</span>
      </div>
      <p>{selectedGroup.description || "No description yet."}</p>

      <section className="group-section">
        <h3>Members</h3>
        <div className="mini-list">
          {selectedGroupMembers.length === 0 ? (
            <p className="muted">No members yet.</p>
          ) : (
            selectedGroupMembers.map((member) => (
              <div className="mini-user" key={String(member.group_id) + "-" + String(member.user_id)}>
                <Avatar user={member} className="tiny" />
                <span>{member.display_name}</span>
                <span className="muted">{member.role}</span>
              </div>
            ))
          )}
        </div>
      </section>

      {selectedGroup.is_member ? (
        <section className="group-section">
          <h3>Invite someone</h3>
          <form className="tool-form" onSubmit={onInviteUser}>
            <input value={groupInviteLogin} onChange={(event) => onGroupInviteLoginChange(event.target.value)} placeholder="Username or email" />
            <button className="primary-button" type="submit" disabled={loading}>Send invite</button>
          </form>
        </section>
      ) : null}

      {selectedGroup.is_member ? (
        <section className="group-section">
          <div className="feed-header">
            <h3>Group posts</h3>
          </div>
          <form className="tool-form" onSubmit={onCreateGroupPost}>
            <textarea name="content" value={groupPostForm.content} onChange={onGroupPostChange} rows="3" placeholder="Share something with the group" />
            <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onGroupPostChange} />
            <button className="primary-button" type="submit" disabled={loading}>Create group post</button>
          </form>
          <div className="feed-list">
            {selectedGroupPosts.length === 0 ? (
              <p className="muted">No posts yet.</p>
            ) : (
              selectedGroupPosts.map((post) => (
                <article className="post-card" key={post.id}>
                  <header className="post-header">
                    <Avatar user={postAvatarUser(post, currentUser)} className="small" />
                    <div>
                      <strong>{postAuthorLabel(post, currentUser)}</strong>
                      <p>{formatDate(post.created_at)}</p>
                    </div>
                  </header>
                  <p className="post-content">{post.content}</p>
                  {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
                  <footer className="post-footer post-actions">
                    <div className="button-row">
                      <span>Group post</span>
                      <button className="ghost-button" type="button" onClick={() => onToggleGroupPostComments(post.id)} disabled={Boolean(groupPostCommentLoading[post.id])}>
                        {groupPostOpenComments[post.id] ? "Hide comments" : "Comments"}
                      </button>
                      {groupPostCommentLoading[post.id] ? <span className="muted">Loading...</span> : null}
                    </div>
                    {Number(post.user_id) === Number(currentUser.id) ? (
                      <button className="text-button danger" type="button" onClick={() => onDeleteGroupPost(post.id)} disabled={loading}>Delete</button>
                    ) : null}
                  </footer>
                  {groupPostOpenComments[post.id] ? (
                    <section className="post-comments">
                      <div className="comment-list">
                        {(groupPostCommentsByPost[post.id] || []).length === 0 ? (
                          <p className="muted">No comments yet.</p>
                        ) : (
                          (groupPostCommentsByPost[post.id] || []).map((comment) => (
                            <div className="comment-card" key={comment.id}>
                              <Avatar user={commentAvatarUser(comment, currentUser)} className="tiny" />
                              <strong>{commentAuthorLabel(comment, currentUser)}</strong>
                              <p>{comment.content || "Image comment"}</p>
                              {comment.image_url ? <img className="post-image" src={comment.image_url} alt="" /> : null}
                              <span>{formatDate(comment.created_at)}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <form className="comment-form-inline" onSubmit={(event) => onCreateGroupPostComment(post.id, event)}>
                        <textarea name="content" value={(groupPostCommentDrafts[post.id] || { content: "", image_file: null }).content} onChange={(event) => onGroupPostCommentDraftChange(post.id, event)} rows="3" placeholder="Write a comment" />
                        <div className="comment-form-actions">
                          <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={(event) => onGroupPostCommentDraftChange(post.id, event)} />
                          <button className="primary-button" type="submit" disabled={loading}>Add comment</button>
                        </div>
                        {(groupPostCommentDrafts[post.id] || { image_file: null }).image_file ? <p className="inline-note">Attached: {(groupPostCommentDrafts[post.id] || { image_file: null }).image_file.name}</p> : null}
                      </form>
                    </section>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </section>
      ) : null}

      {selectedGroup.is_member ? (
        <section className="group-section">
          <h3>Events</h3>
          <form className="tool-form" onSubmit={onCreateEvent}>
            <input name="title" value={groupEventForm.title} onChange={onGroupEventChange} placeholder="Event title" />
            <textarea name="description" value={groupEventForm.description} onChange={onGroupEventChange} rows="2" placeholder="Event description" />
            <input name="event_time" type="datetime-local" value={groupEventForm.event_time} onChange={onGroupEventChange} />
            <button className="primary-button" type="submit" disabled={loading}>Create event</button>
          </form>
          <div className="event-list">
            {selectedGroupEvents.length === 0 ? (
              <p className="muted">No events yet.</p>
            ) : (
              selectedGroupEvents.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="card-title-row">
                    <strong>{event.title}</strong>
                    <span className="muted">{formatDate(event.event_time)}</span>
                  </div>
                  <p>{event.description || "No description."}</p>
                  <div className="button-row">
                    <button className="primary-button" type="button" onClick={() => onRespondEvent(event.id, "going")} disabled={loading}>Going</button>
                    <button className="ghost-button" type="button" onClick={() => onRespondEvent(event.id, "not_going")} disabled={loading}>Not going</button>
                    {event.my_response ? <span className="event-response">You: {event.my_response}</span> : null}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      ) : null}

      {selectedGroup.is_member ? (
        <section className="group-section">
          <div className="feed-header">
            <h3>Group chat</h3>
          </div>
          <div className="chat-thread group-chat-thread">
            {groupMessages.length === 0 ? (
              <p className="muted">No messages yet.</p>
            ) : (
              groupMessages.map((message) => (
                <MessageBubble
                  key={message.id}
                  name={message.sender_name || "Unknown user"}
                  content={message.content}
                  createdAt={message.created_at}
                />
              ))
            )}
          </div>
          <form className="tool-form" onSubmit={onSendGroupChat}>
            <textarea
              name="content"
              value={groupChatForm.content}
              onChange={onGroupChatChange}
              rows="3"
              placeholder="Send a message to the whole group"
            />
            <button className="primary-button" type="submit" disabled={loading}>Send group message</button>
          </form>
        </section>
      ) : null}

      {selectedGroup.is_creator && relevantJoinRequests.length > 0 ? (
        <section className="group-section">
          <h3>Requests</h3>
          <div className="request-list">
            {relevantJoinRequests.map((request) => (
              <div className="mini-request" key={request.id}>
                <p>{request.requester_name} wants to join.</p>
                <div className="button-row">
                  <button className="primary-button" type="button" onClick={() => onJoinRequestDecision(request.id, "accept")} disabled={loading}>Accept</button>
                  <button className="ghost-button" type="button" onClick={() => onJoinRequestDecision(request.id, "reject")} disabled={loading}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
