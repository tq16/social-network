// The private conversation panel: header, lookup form, scrollable thread
// (with "load older on scroll-up" behavior) and the composer.
// All scroll logic is carried over verbatim from the old MessagesPage.
import { useEffect, useRef } from "react";

import { Avatar } from "../common/Avatar";
import { MessageBubble } from "./MessageBubble";

export function ChatWindow({
  currentUser,
  activeUser,
  activeName,
  chatForm,
  chatMessages,
  chatHasMore,
  chatHistoryLoading,
  loading,
  onChatChange,
  onLoadMoreMessages,
  onSendChat,
}) {
  const threadRef = useRef(null);
  const previousScrollHeightRef = useRef(0);
  const loadingOlderRef = useRef(false);
  const hasActiveConversation = Boolean(chatForm.target_user_id);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) {
      return;
    }
    thread.scrollTop = thread.scrollHeight;
  }, [chatForm.target_user_id]);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) {
      return;
    }

    if (loadingOlderRef.current) {
      thread.scrollTop = thread.scrollHeight - previousScrollHeightRef.current;
      loadingOlderRef.current = false;
      return;
    }

    thread.scrollTop = thread.scrollHeight;
  }, [chatMessages]);

  function handleThreadScroll() {
    const thread = threadRef.current;
    if (!thread || thread.scrollTop > 40 || !chatHasMore || chatHistoryLoading) {
      return;
    }

    previousScrollHeightRef.current = thread.scrollHeight;
    loadingOlderRef.current = true;
    void onLoadMoreMessages().finally(() => {
      window.setTimeout(() => {
        loadingOlderRef.current = false;
      }, 200);
    });
  }

  return (
    <section className="messages-panel">
      {hasActiveConversation ? (
        <>
          <header className="messages-header">
            <Avatar user={activeUser || currentUser} />
            <div>
              <h2>{activeName}</h2>
              <p className="muted">Private conversation</p>
            </div>
          </header>

          <div className="chat-thread messages-thread" ref={threadRef} onScroll={handleThreadScroll}>
            {chatHistoryLoading ? <p className="muted load-more-note">Loading older messages...</p> : null}
            {!chatHistoryLoading && chatHasMore ? <p className="muted load-more-note">Scroll up for older messages</p> : null}
            {chatMessages.length === 0 ? (
              <p className="muted messages-thread-empty">No messages yet.</p>
            ) : (
              chatMessages.map((message) => {
                const isIncoming = message.sender_id === Number(chatForm.target_user_id);
                return (
                  <MessageBubble
                    key={message.id}
                    name={isIncoming ? activeName : "You"}
                    content={message.content}
                    createdAt={message.created_at}
                    variant={isIncoming ? "incoming" : "outgoing"}
                  />
                );
              })
            )}
          </div>

          <form className="message-composer" onSubmit={onSendChat}>
            <textarea
              name="content"
              value={chatForm.content}
              onChange={onChatChange}
              rows="2"
              placeholder="Write a message..."
            />
            <button className="primary-button" type="submit" disabled={loading || !chatForm.target_user_id}>Send</button>
          </form>
        </>
      ) : (
        <div className="messages-welcome">
          <Avatar user={currentUser} />
          <h2>Select a conversation</h2>
          <p>Choose someone from the left or search for a user to start chatting.</p>
        </div>
      )}
    </section>
  );
}
