// Selected group modal. Members see posts, events, chat and member tools;
// non-members see only group metadata plus the existing join-request action.
import { useEffect, useState } from "react";

import { Avatar } from "../components/common/Avatar";
import {
  commentAuthorLabel,
  commentAvatarUser,
  formatDate,
  postAuthorLabel,
  postAvatarUser,
} from "../utils/helpers.jsx";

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
  onClose,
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
  variant = "modal",
}) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [renderDetailsPanel, setRenderDetailsPanel] = useState(false);
  const [renderChatPanel, setRenderChatPanel] = useState(false);
  const relevantJoinRequests = selectedGroup
    ? groupJoinRequests.filter((request) => Number(request.group_id) === Number(selectedGroup.id))
    : [];
  const creator = selectedGroupMembers.find((member) => member.role === "creator" || Number(member.user_id) === Number(selectedGroup.creator_id));
  const isMember = Boolean(selectedGroup.is_member);

  useEffect(() => {
    if (variant !== "modal") {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, variant]);

  useEffect(() => {
    if (isDetailsOpen) {
      setRenderDetailsPanel(true);
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setRenderDetailsPanel(false), 410);
    return () => window.clearTimeout(timeoutId);
  }, [isDetailsOpen]);

  useEffect(() => {
    if (isChatOpen) {
      setRenderChatPanel(true);
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setRenderChatPanel(false), 410);
    return () => window.clearTimeout(timeoutId);
  }, [isChatOpen]);

  if (variant === "page" && isMember) {
    return (
      <section className="group-space-layout">
        {renderDetailsPanel ? (
          <div className="details-panel-slot">
            <aside className={isDetailsOpen ? "details-panel" : "details-panel is-closing"} aria-label="Group details">
              <button className="group-slider-close" type="button" onClick={() => setIsDetailsOpen(false)} aria-label="Close group details">
                X
              </button>
              <div className="group-panel-body">
                <GroupMetaCard group={selectedGroup} creator={creator} />
                <section className="group-modal-panel">
                  <h3>Send Invite</h3>
                  <form className="tool-form" onSubmit={onInviteUser}>
                    <input value={groupInviteLogin} onChange={(event) => onGroupInviteLoginChange(event.target.value)} placeholder="Username or email" />
                    <button className="primary-button" type="submit" disabled={loading}>Send invite</button>
                  </form>
                </section>
                <GroupMembersSection members={selectedGroupMembers} />
                <section className="group-modal-panel">
                  <h3>Actions</h3>
                  <button className="ghost-button danger" type="button" disabled title="No existing backend endpoint is available for leaving groups.">
                    Exit Group
                  </button>
                </section>
              </div>
            </aside>
          </div>
        ) : null}

        <main className="group-space-main">
          <header className="group-detail-header group-space-header">
            <span className="group-icon" aria-hidden="true">
              {selectedGroup.title?.[0]?.toUpperCase() || "G"}
            </span>
            <div>
              <p className="eyebrow">Group space</p>
              <h2 id="group-detail-title">{selectedGroup.title}</h2>
              <p>{selectedGroup.description || "No description yet."}</p>
            </div>
            <div className="group-space-actions" aria-label="Group actions">
              <button className="ghost-button" type="button" onClick={onClose}>
                Back to Groups
              </button>
              <button className="ghost-button" type="button" onClick={() => setIsDetailsOpen((isOpen) => !isOpen)}>
                Group Details
              </button>
              <button className="ghost-button" type="button" onClick={() => setIsChatOpen((isOpen) => !isOpen)}>
                Open Chat
              </button>
            </div>
          </header>
          <GroupPostsSection
            currentUser={currentUser}
            posts={selectedGroupPosts}
            commentsByPost={groupPostCommentsByPost}
            openComments={groupPostOpenComments}
            commentDrafts={groupPostCommentDrafts}
            commentLoading={groupPostCommentLoading}
            loading={loading}
            showForm={false}
            onToggleGroupPostComments={onToggleGroupPostComments}
            onDeleteGroupPost={onDeleteGroupPost}
            onCreateGroupPostComment={onCreateGroupPostComment}
            onGroupPostCommentDraftChange={onGroupPostCommentDraftChange}
          />
        </main>

        {renderChatPanel ? (
          <div className="chat-panel-slot">
            <aside className={isChatOpen ? "chat-panel" : "chat-panel is-closing"} aria-label="Group chat">
              <button className="group-slider-close" type="button" onClick={() => setIsChatOpen(false)} aria-label="Close group chat">
                X
              </button>
              <GroupChatSection
                currentUser={currentUser}
                messages={groupMessages}
                groupChatForm={groupChatForm}
                loading={loading}
                onGroupChatChange={onGroupChatChange}
                onSendGroupChat={onSendGroupChat}
                variant="slider"
              />
            </aside>
          </div>
        ) : null}
      </section>
    );
  }

  const content = (
    <section
      className={[
        variant === "page" ? "group-detail-page-card" : "group-detail-modal",
        isMember ? "member" : "join",
      ].join(" ")}
      role={variant === "modal" ? "dialog" : undefined}
      aria-modal={variant === "modal" ? "true" : undefined}
      aria-labelledby="group-detail-title"
      onMouseDown={variant === "modal" ? (event) => event.stopPropagation() : undefined}
    >
      {variant === "modal" ? (
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close group details">
          X
        </button>
      ) : null}

      <header className="group-detail-header">
        <span className="group-icon" aria-hidden="true">
          {selectedGroup.title?.[0]?.toUpperCase() || "G"}
        </span>
        <div>
          <p className="eyebrow">{isMember ? "Group space" : "Group preview"}</p>
          <h2 id="group-detail-title">{selectedGroup.title}</h2>
          <p>{selectedGroup.description || "No description yet."}</p>
        </div>
      </header>

      {isMember ? (
        <div className="group-detail-grid">
          <main className="group-detail-main">
            <GroupPostsSection
              currentUser={currentUser}
              posts={selectedGroupPosts}
              groupPostForm={groupPostForm}
              commentsByPost={groupPostCommentsByPost}
              openComments={groupPostOpenComments}
              commentDrafts={groupPostCommentDrafts}
              commentLoading={groupPostCommentLoading}
              loading={loading}
              onCreateGroupPost={onCreateGroupPost}
              onGroupPostChange={onGroupPostChange}
              onToggleGroupPostComments={onToggleGroupPostComments}
              onDeleteGroupPost={onDeleteGroupPost}
              onCreateGroupPostComment={onCreateGroupPostComment}
              onGroupPostCommentDraftChange={onGroupPostCommentDraftChange}
            />

            <GroupChatSection
              messages={groupMessages}
              groupChatForm={groupChatForm}
              loading={loading}
              onGroupChatChange={onGroupChatChange}
              onSendGroupChat={onSendGroupChat}
            />
          </main>

          <aside className="group-detail-side">
            <GroupMetaCard group={selectedGroup} creator={creator} />
            <GroupEventsSection
              events={selectedGroupEvents}
              groupEventForm={groupEventForm}
              loading={loading}
              onGroupEventChange={onGroupEventChange}
              onCreateEvent={onCreateEvent}
              onRespondEvent={onRespondEvent}
            />
            <GroupMembersSection members={selectedGroupMembers} />
            <section className="group-modal-panel">
              <h3>Actions</h3>
              <form className="tool-form" onSubmit={onInviteUser}>
                <input value={groupInviteLogin} onChange={(event) => onGroupInviteLoginChange(event.target.value)} placeholder="Username or email" />
                <button className="primary-button" type="submit" disabled={loading}>Send invite</button>
              </form>
              <button className="ghost-button danger" type="button" disabled title="No existing backend endpoint is available for leaving groups.">
                Exit Group
              </button>
            </section>
            {selectedGroup.is_creator && relevantJoinRequests.length > 0 ? (
              <GroupRequestsSection requests={relevantJoinRequests} loading={loading} onJoinRequestDecision={onJoinRequestDecision} />
            ) : null}
          </aside>
        </div>
      ) : (
        <div className="group-join-preview">
          <GroupMetaCard group={selectedGroup} creator={creator} />
          <button className="primary-button" type="button" onClick={() => onRequestJoin(selectedGroup.id)} disabled={loading}>
            Request to Join
          </button>
        </div>
      )}
    </section>
  );

  if (variant === "page") {
    return content;
  }

  return (
    <div className="group-detail-backdrop" onMouseDown={onClose} role="presentation">
      {content}
    </div>
  );
}

function GroupMetaCard({ group, creator }) {
  return (
    <section className="group-modal-panel">
      <h3>Group Details</h3>
      <div className="group-details-summary">
        <strong>{group.title}</strong>
        <p>{group.description || "No description yet."}</p>
      </div>
      <dl className="group-meta-list">
        <div>
          <dt>Members</dt>
          <dd>{group.member_count}</dd>
        </div>
        <div>
          <dt>Creator</dt>
          <dd>{creator?.display_name || (group.creator_id ? `User #${group.creator_id}` : "Unknown")}</dd>
        </div>
        {group.created_at ? (
          <div>
            <dt>Created</dt>
            <dd>{formatDate(group.created_at)}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

function GroupPostsSection({
  currentUser,
  posts,
  groupPostForm = { content: "", image_file: null },
  commentsByPost,
  openComments,
  commentDrafts,
  commentLoading,
  loading,
  onCreateGroupPost,
  onGroupPostChange,
  onToggleGroupPostComments,
  onDeleteGroupPost,
  onCreateGroupPostComment,
  onGroupPostCommentDraftChange,
  showForm = true,
}) {
  return (
    <section className="group-modal-panel group-posts-section">
      <div className="feed-header">
        <h3>Group Posts</h3>
      </div>
      {showForm ? (
        <form className="tool-form" onSubmit={onCreateGroupPost}>
          <textarea name="content" value={groupPostForm.content} onChange={onGroupPostChange} rows="3" placeholder="Share something with the group" />
          <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onGroupPostChange} />
          <button className="primary-button" type="submit" disabled={loading}>Create group post</button>
        </form>
      ) : null}
      <div className="feed-list">
        {posts.length === 0 ? (
          <p className="muted">No posts yet.</p>
        ) : (
          posts.map((post) => (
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
                  <button className="ghost-button" type="button" onClick={() => onToggleGroupPostComments(post.id)} disabled={Boolean(commentLoading[post.id])}>
                    {openComments[post.id] ? "Hide comments" : "Comments"}
                  </button>
                  {commentLoading[post.id] ? <span className="muted">Loading...</span> : null}
                </div>
                {Number(post.user_id) === Number(currentUser.id) ? (
                  <button className="text-button danger" type="button" onClick={() => onDeleteGroupPost(post.id)} disabled={loading}>Delete</button>
                ) : null}
              </footer>
              {openComments[post.id] ? (
                <section className="post-comments">
                  <div className="comment-list">
                    {(commentsByPost[post.id] || []).length === 0 ? (
                      <p className="muted">No comments yet.</p>
                    ) : (
                      (commentsByPost[post.id] || []).map((comment) => (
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
                    <textarea name="content" value={(commentDrafts[post.id] || { content: "", image_file: null }).content} onChange={(event) => onGroupPostCommentDraftChange(post.id, event)} rows="3" placeholder="Write a comment" />
                    <div className="comment-form-actions">
                      <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={(event) => onGroupPostCommentDraftChange(post.id, event)} />
                      <button className="primary-button" type="submit" disabled={loading}>Add comment</button>
                    </div>
                    {(commentDrafts[post.id] || { image_file: null }).image_file ? <p className="inline-note">Attached: {(commentDrafts[post.id] || { image_file: null }).image_file.name}</p> : null}
                  </form>
                </section>
              ) : null}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function GroupChatSection({ currentUser, messages, groupChatForm, loading, onGroupChatChange, onSendGroupChat, variant = "card" }) {
  if (variant === "slider") {
    return (
      <section className="group-chat-panel">
        <header className="group-chat-panel-head">
          <h3>Group Chat</h3>
        </header>
        <div className="group-chat-messages">
          {messages.length === 0 ? (
            <p className="muted">No messages yet.</p>
          ) : (
            messages.map((message) => {
              const isMine = Number(message.sender_id) === Number(currentUser.id);
              return (
                <article className={isMine ? "group-chat-bubble mine" : "group-chat-bubble"} key={message.id}>
                  {!isMine ? <strong>{message.sender_name || "Unknown user"}</strong> : null}
                  <p>{message.content}</p>
                  <span>{formatDate(message.created_at)}</span>
                </article>
              );
            })
          )}
        </div>
        <form className="group-chat-input" onSubmit={onSendGroupChat}>
          <textarea
            name="content"
            value={groupChatForm.content}
            onChange={onGroupChatChange}
            rows="2"
            placeholder="Message"
          />
          <button className="primary-button" type="submit" disabled={loading}>Send</button>
        </form>
      </section>
    );
  }

  return (
    <section className="group-modal-panel">
      <div className="feed-header">
        <h3>Group Chat</h3>
      </div>
      <div className="chat-thread group-chat-thread">
        {messages.length === 0 ? (
          <p className="muted">No messages yet.</p>
        ) : (
          messages.map((message) => (
            <div className="chat-message" key={message.id}>
              <strong>{message.sender_name || "Unknown user"}</strong>
              <p>{message.content}</p>
              <span>{formatDate(message.created_at)}</span>
            </div>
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
  );
}

function GroupEventsSection({ events, groupEventForm, loading, onGroupEventChange, onCreateEvent, onRespondEvent }) {
  return (
    <section className="group-modal-panel">
      <h3>Events</h3>
      <form className="tool-form" onSubmit={onCreateEvent}>
        <input name="title" value={groupEventForm.title} onChange={onGroupEventChange} placeholder="Event title" />
        <textarea name="description" value={groupEventForm.description} onChange={onGroupEventChange} rows="2" placeholder="Event description" />
        <input name="event_time" type="datetime-local" value={groupEventForm.event_time} onChange={onGroupEventChange} />
        <button className="primary-button" type="submit" disabled={loading}>Create event</button>
      </form>
      <div className="event-list">
        {events.length === 0 ? (
          <p className="muted">No events yet.</p>
        ) : (
          events.map((event) => (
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
  );
}

function GroupMembersSection({ members }) {
  return (
    <section className="group-modal-panel">
      <h3>Members</h3>
      <div className="mini-list">
        {members.length === 0 ? (
          <p className="muted">No members yet.</p>
        ) : (
          members.map((member) => (
            <div className="mini-user" key={String(member.group_id) + "-" + String(member.user_id)}>
              <Avatar user={member} className="tiny" />
              <span>{member.display_name}</span>
              <span className="muted">{member.role}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function GroupRequestsSection({ requests, loading, onJoinRequestDecision }) {
  return (
    <section className="group-modal-panel">
      <h3>Requests</h3>
      <div className="request-list">
        {requests.map((request) => (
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
  );
}
