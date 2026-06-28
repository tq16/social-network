// Selected group modal. Members see posts, events, chat and member tools;
// non-members see only group metadata plus the existing join-request action.
import { useEffect, useRef, useState } from "react";

import { Avatar } from "../components/common/Avatar";
import { UploadField } from "../components/common/UploadField";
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
  const [selectedEventID, setSelectedEventID] = useState("");
  const relevantJoinRequests = selectedGroup
    ? groupJoinRequests.filter((request) => Number(request.group_id) === Number(selectedGroup.id))
    : [];
  const creator = selectedGroupMembers.find((member) => member.role === "creator" || Number(member.user_id) === Number(selectedGroup.creator_id));
  const isMember = Boolean(selectedGroup.is_member);
  const selectedEvent = selectedEventID
    ? selectedGroupEvents.find((event) => Number(event.id) === Number(selectedEventID))
    : null;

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
    const timeoutId = window.setTimeout(
      () => setRenderDetailsPanel(isDetailsOpen),
      isDetailsOpen ? 0 : 410,
    );
    return () => window.clearTimeout(timeoutId);
  }, [isDetailsOpen]);

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setRenderChatPanel(isChatOpen),
      isChatOpen ? 0 : 410,
    );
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
                <button className="group-exit-button" type="button" disabled title="No existing backend endpoint is available for leaving groups.">
                  Exit Group
                </button>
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
              <button className="group-action-button" type="button" onClick={onClose}>
                <span aria-hidden="true">←</span>
                Back to Groups
              </button>
              <button
                className={isDetailsOpen ? "group-action-button details-active" : "group-action-button"}
                type="button"
                onClick={() => setIsDetailsOpen((isOpen) => !isOpen)}
                aria-pressed={isDetailsOpen}
              >
                <span aria-hidden="true">i</span>
                Group Details
              </button>
              <button
                className={isChatOpen ? "group-action-button chat-active" : "group-action-button"}
                type="button"
                onClick={() => setIsChatOpen((isOpen) => !isOpen)}
                aria-pressed={isChatOpen}
              >
                <span aria-hidden="true">✉</span>
                Open Chat
              </button>
            </div>
          </header>
          <div className="group-space-content">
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
            <GroupEventsPanel events={selectedGroupEvents} onSelectEvent={(event) => setSelectedEventID(event.id)} />
          </div>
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

        {selectedEvent ? (
          <EventDetailsModal
            event={selectedEvent}
            loading={loading}
            onClose={() => setSelectedEventID("")}
            onRespondEvent={onRespondEvent}
          />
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
  const [selectedPostID, setSelectedPostID] = useState("");
  const [isClosingPost, setIsClosingPost] = useState(false);
  const feedListRef = useRef(null);
  const listScrollTopRef = useRef(0);
  const closeTimeoutRef = useRef(null);
  const selectedPost = selectedPostID
    ? posts.find((post) => Number(post.id) === Number(selectedPostID))
    : null;

  useEffect(() => () => window.clearTimeout(closeTimeoutRef.current), []);

  useEffect(() => {
    if (!selectedPostID || selectedPost || isClosingPost) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setSelectedPostID(""), 0);
    return () => window.clearTimeout(timeoutId);
  }, [isClosingPost, selectedPost, selectedPostID]);

  function openPost(post) {
    listScrollTopRef.current = feedListRef.current?.scrollTop || 0;
    setIsClosingPost(false);
    setSelectedPostID(post.id);
    if (!openComments[post.id]) {
      onToggleGroupPostComments(post.id);
    }
  }

  function closePost() {
    setIsClosingPost(true);
    window.clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = window.setTimeout(() => {
      setSelectedPostID("");
      setIsClosingPost(false);
      window.requestAnimationFrame(() => {
        if (feedListRef.current) {
          feedListRef.current.scrollTop = listScrollTopRef.current;
        }
      });
    }, 430);
  }

  async function deleteSelectedPost() {
    if (!selectedPost) {
      return;
    }
    const didDelete = await onDeleteGroupPost(selectedPost.id);
    if (didDelete !== false) {
      setSelectedPostID("");
      setIsClosingPost(false);
    }
  }

  return (
    <section className="group-modal-panel group-posts-section">
      {selectedPost ? (
        <GroupPostDetailView
          currentUser={currentUser}
          post={selectedPost}
          comments={commentsByPost[selectedPost.id] || []}
          commentDraft={commentDrafts[selectedPost.id] || { content: "", image_file: null }}
          commentLoading={Boolean(commentLoading[selectedPost.id])}
          loading={loading}
          isClosing={isClosingPost}
          onBack={closePost}
          onDelete={deleteSelectedPost}
          onCreateComment={onCreateGroupPostComment}
          onCommentDraftChange={onGroupPostCommentDraftChange}
        />
      ) : (
        <>
          <div className="feed-header">
            <h3>Group Posts</h3>
          </div>
          {showForm ? (
            <form className="tool-form" onSubmit={onCreateGroupPost}>
              <textarea name="content" value={groupPostForm.content} onChange={onGroupPostChange} rows="3" placeholder="Share something with the group" />
              <UploadField
                name="image_file"
                accept="image/jpeg,image/png,image/gif"
                file={groupPostForm.image_file}
                onChange={onGroupPostChange}
                title="Upload Group Post Image"
                disabled={loading}
              />
              <button className="primary-button" type="submit" disabled={loading}>Create group post</button>
            </form>
          ) : null}
          <div className="feed-list group-post-list" ref={feedListRef}>
            {posts.length === 0 ? (
              <p className="muted">No posts yet.</p>
            ) : (
              posts.map((post) => (
                <article
                  className="post-card group-post-preview"
                  key={post.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openPost(post)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openPost(post);
                    }
                  }}
                >
                  <header className="post-header">
                    <Avatar user={postAvatarUser(post, currentUser)} className="small" />
                    <div>
                      <strong>{postAuthorLabel(post, currentUser)}</strong>
                      <p>{formatDate(post.created_at)}</p>
                    </div>
                  </header>
                  <p className="post-content">{post.content}</p>
                  {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
                </article>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}

function GroupPostDetailView({
  currentUser,
  post,
  comments,
  commentDraft,
  commentLoading,
  loading,
  isClosing,
  onBack,
  onDelete,
  onCreateComment,
  onCommentDraftChange,
}) {
  return (
    <div className={isClosing ? "group-post-detail is-closing" : "group-post-detail"}>
      <header className="group-post-detail-toolbar">
        <div>
          <button className="group-post-back" type="button" onClick={onBack} aria-label="Back to group posts">
            ←
          </button>
          <h3>Group Post</h3>
        </div>
        {Number(post.user_id) === Number(currentUser.id) ? (
          <button className="group-post-delete" type="button" onClick={onDelete} disabled={loading}>
            Delete
          </button>
        ) : null}
      </header>
      <div className="group-post-detail-scroll">
        <article className="group-post-detail-card">
          <header className="post-header">
            <Avatar user={postAvatarUser(post, currentUser)} className="small" />
            <div>
              <strong>{postAuthorLabel(post, currentUser)}</strong>
              <p>{formatDate(post.created_at)}</p>
            </div>
          </header>
          <p className="post-content">{post.content}</p>
          {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
        </article>
        <section className="group-post-detail-comments">
          <div className="feed-header">
            <h3>Comments</h3>
            {commentLoading ? <p className="muted">Loading comments...</p> : null}
          </div>
          <div className="comment-list">
            {comments.length === 0 ? (
              <p className="muted">No comments yet.</p>
            ) : (
              comments.map((comment) => (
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
          <form className="comment-form-inline" onSubmit={(event) => onCreateComment(post.id, event)}>
            <textarea name="content" value={commentDraft.content} onChange={(event) => onCommentDraftChange(post.id, event)} rows="3" placeholder="Write a comment" />
            <div className="comment-form-actions">
              <UploadField
                name="image_file"
                accept="image/jpeg,image/png,image/gif"
                file={commentDraft.image_file}
                onChange={(event) => onCommentDraftChange(post.id, event)}
                title="Attach Comment Image"
                disabled={loading}
              />
              <button className="primary-button" type="submit" disabled={loading}>Send comment</button>
            </div>
          </form>
        </section>
      </div>
    </div>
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

function GroupEventsPanel({ events, onSelectEvent }) {
  const [now, setNow] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState("open");
  const [eventListModal, setEventListModal] = useState("");
  const upcomingEvents = events.filter((event) => !isEventFinished(event, now));
  const openEvents = upcomingEvents
    .filter((event) => isEventVotingOpen(event, now))
    .sort((left, right) => getEventVotingExpiresTime(left) - getEventVotingExpiresTime(right));
  const closedEvents = upcomingEvents
    .filter((event) => !isEventVotingOpen(event, now))
    .sort((left, right) => getEventVotingExpiresTime(right) - getEventVotingExpiresTime(left));
  const activeEvents = activeTab === "open" ? openEvents : closedEvents;
  const visibleEvents = activeEvents.slice(0, 3);

  useEffect(() => {
    const intervalID = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalID);
  }, []);

  return (
    <aside className="group-events-panel">
      <header className="group-events-panel-head">
        <h3>Events</h3>
      </header>
      <div className="group-events-tabs" role="tablist" aria-label="Event voting status">
        <button className={activeTab === "open" ? "active" : ""} type="button" onClick={() => setActiveTab("open")}>
          Open to vote <span>{openEvents.length}</span>
        </button>
        <button className={activeTab === "closed" ? "active" : ""} type="button" onClick={() => setActiveTab("closed")}>
          Voting closed <span>{closedEvents.length}</span>
        </button>
      </div>
      <div className="group-events-list">
        {upcomingEvents.length === 0 ? (
          <p className="muted">No upcoming events.</p>
        ) : visibleEvents.length > 0 ? (
          visibleEvents.map((event) => (
            <FeaturedEventCard event={event} now={now} onSelectEvent={onSelectEvent} key={event.id} />
          ))
        ) : (
          <p className="muted">{activeTab === "open" ? "No events are open to vote." : "No events have closed voting."}</p>
        )}
      </div>
      {activeEvents.length > 0 ? (
        <button className="ghost-button group-events-view-all" type="button" onClick={() => setEventListModal(activeTab)}>
          {activeTab === "open" ? "View all open events" : "View all closed events"}
        </button>
      ) : null}
      {eventListModal ? (
        <EventListModal
          title={eventListModal === "open" ? "Open events" : "Closed voting events"}
          events={eventListModal === "open" ? openEvents : closedEvents}
          now={now}
          onClose={() => setEventListModal("")}
          onSelectEvent={(event) => {
            setEventListModal("");
            onSelectEvent(event);
          }}
        />
      ) : null}
    </aside>
  );
}

function FeaturedEventCard({ event, now, onSelectEvent }) {
  return (
    <button className="group-event-card featured" type="button" onClick={() => onSelectEvent(event)}>
      <span className={isEventVotingOpen(event, now) ? "group-event-status open" : "group-event-status closed"}>
        {getEventVotingStatus(event, now)}
      </span>
      <strong>{event.title}</strong>
      <span>{formatDate(event.event_time)}</span>
      {event.description ? <p>{event.description}</p> : null}
      <EventVoteSummary event={event} />
      {event.my_response ? <small>Your response: {formatEventResponse(event.my_response)}</small> : null}
    </button>
  );
}

function EventListModal({ title, events, now, onClose, onSelectEvent }) {
  return (
    <div className="event-detail-backdrop" onMouseDown={onClose} role="presentation">
      <section className="event-list-modal" role="dialog" aria-modal="true" aria-labelledby="event-list-modal-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close events list">
          X
        </button>
        <header className="event-detail-head">
          <p className="eyebrow">Events</p>
          <h3 id="event-list-modal-title">{title}</h3>
        </header>
        <div className="event-list-modal-grid">
          {events.map((event) => (
            <FeaturedEventCard event={event} now={now} onSelectEvent={onSelectEvent} key={event.id} />
          ))}
        </div>
      </section>
    </div>
  );
}

function EventVoteSummary({ event }) {
  return (
    <span className="group-event-votes">
      <span>Going {Number(event.going_count || 0)}</span>
      <span>Not going {Number(event.not_going_count || 0)}</span>
    </span>
  );
}

function EventDetailsModal({ event, loading, onClose, onRespondEvent }) {
  const goingCount = Number(event.going_count || 0);
  const notGoingCount = Number(event.not_going_count || 0);
  const [now, setNow] = useState(() => Date.now());
  const votingExpiresAt = event.voting_expires_at ? new Date(event.voting_expires_at).getTime() : null;
  const hasExpiration = Boolean(votingExpiresAt && !Number.isNaN(votingExpiresAt));
  const votingIsOpen = hasExpiration ? now < votingExpiresAt : event.voting_is_open !== false;
  const votingLabel = votingIsOpen && hasExpiration
    ? "Voting closes in: " + formatRemainingTime(votingExpiresAt - now)
    : votingIsOpen
      ? "Voting is open"
      : "Voting closed";

  useEffect(() => {
    if (!hasExpiration || !votingIsOpen) {
      return undefined;
    }
    const intervalID = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalID);
  }, [hasExpiration, votingIsOpen]);

  async function handleResponse(response) {
    await onRespondEvent(event.id, response);
  }

  return (
    <div className="event-detail-backdrop" onMouseDown={onClose} role="presentation">
      <section className="event-detail-modal" role="dialog" aria-modal="true" aria-labelledby="event-detail-title" onMouseDown={(mouseEvent) => mouseEvent.stopPropagation()}>
        <button className="group-modal-close" type="button" onClick={onClose} aria-label="Close event details">
          X
        </button>
        <div className="event-detail-head">
          <p className="eyebrow">Event</p>
          <h3 id="event-detail-title">{event.title}</h3>
          <span>{formatDate(event.event_time)}</span>
        </div>
        <p>{event.description || "No description."}</p>
        <div className={votingIsOpen ? "event-voting-state open" : "event-voting-state closed"}>
          {votingLabel}
        </div>
        <div className="event-rsvp-options" aria-label="Event RSVP options">
          <button
            className={event.my_response === "going" ? "event-rsvp-option selected" : "event-rsvp-option"}
            type="button"
            onClick={() => handleResponse("going")}
            disabled={loading || !votingIsOpen}
          >
            <span>Going</span>
            <strong>{goingCount}</strong>
          </button>
          <button
            className={event.my_response === "not_going" ? "event-rsvp-option selected" : "event-rsvp-option"}
            type="button"
            onClick={() => handleResponse("not_going")}
            disabled={loading || !votingIsOpen}
          >
            <span>Not going</span>
            <strong>{notGoingCount}</strong>
          </button>
        </div>
      </section>
    </div>
  );
}

function isEventVotingOpen(event, now = Date.now()) {
  const votingExpiresAt = getEventVotingExpiresTime(event);
  if (votingExpiresAt && !Number.isNaN(votingExpiresAt)) {
    return now < votingExpiresAt;
  }
  return event.voting_is_open !== false;
}

function isEventFinished(event, now = Date.now()) {
  const eventTime = event.event_time ? new Date(event.event_time).getTime() : null;
  return Boolean(eventTime && !Number.isNaN(eventTime) && eventTime < now);
}

function getEventVotingExpiresTime(event) {
  const votingExpiresAt = event.voting_expires_at ? new Date(event.voting_expires_at).getTime() : null;
  return votingExpiresAt && !Number.isNaN(votingExpiresAt) ? votingExpiresAt : Number.MAX_SAFE_INTEGER;
}

function getEventVotingStatus(event, now = Date.now()) {
  if (!isEventVotingOpen(event, now)) {
    const votingExpiresAt = getEventVotingExpiresTime(event);
    return votingExpiresAt === Number.MAX_SAFE_INTEGER
      ? "Voting closed"
      : "Voting closed " + formatElapsedTime(now - votingExpiresAt) + " ago";
  }
  const votingExpiresAt = getEventVotingExpiresTime(event);
  if (votingExpiresAt !== Number.MAX_SAFE_INTEGER) {
    return "Closes in " + formatRemainingTime(votingExpiresAt - now);
  }
  return "Voting open";
}

function formatElapsedTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  if (totalSeconds < 60) {
    return totalSeconds + "s";
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function formatRemainingTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  if (totalSeconds < 60) {
    return totalSeconds + "s";
  }
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function formatEventResponse(response) {
  return response === "not_going" ? "Not going" : "Going";
}

function GroupEventsSection({ events, groupEventForm, loading, onGroupEventChange, onCreateEvent, onRespondEvent }) {
  return (
    <section className="group-modal-panel">
      <h3>Events</h3>
      <form className="tool-form" onSubmit={onCreateEvent}>
        <input name="title" value={groupEventForm.title} onChange={onGroupEventChange} placeholder="Event title" />
        <textarea name="description" value={groupEventForm.description} onChange={onGroupEventChange} rows="2" placeholder="Event description" />
        <input name="event_time" type="datetime-local" value={groupEventForm.event_time} onChange={onGroupEventChange} />
        <select name="voting_duration_seconds" value={groupEventForm.voting_duration_seconds} onChange={onGroupEventChange} required>
          <option value="5">Voting closes after 5 seconds</option>
          <option value="1800">Voting closes after 30 minutes</option>
          <option value="3600">Voting closes after 1 hour</option>
          <option value="21600">Voting closes after 6 hours</option>
          <option value="43200">Voting closes after 12 hours</option>
          <option value="86400">Voting closes after 24 hours</option>
        </select>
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
