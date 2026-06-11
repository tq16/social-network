// Private messaging page: conversation sidebar + chat window.
import { Avatar } from "../components/common/Avatar";
import { ChatWindow } from "../components/chat/ChatWindow";
import { userLabel } from "../utils/helpers.jsx";

export function ChatPage({
  currentUser,
  myFollowing,
  chatForm,
  chatMessages,
  chatHasMore,
  chatHistoryLoading,
  isChatConnected,
  loading,
  onChatChange,
  onLoadChat,
  onLoadMoreMessages,
  onSendChat,
  onOpenChatWithUser,
}) {
  const activeUser = myFollowing.find((user) => Number(user.id) === Number(chatForm.target_user_id));
  const activeName = activeUser ? userLabel(activeUser) : chatForm.target_login || "Messages";

  return (
    <section className="messages-layout">
      <aside className="messages-sidebar">
        <div className="messages-sidebar-header">
          <div>
            <p className="eyebrow">Conversations</p>
            <h2>Messages</h2>
          </div>
          <span className={isChatConnected ? "chat-badge online" : "chat-badge offline"}>
            {isChatConnected ? "Live" : "Offline"}
          </span>
        </div>

        <div className="conversation-list">
          {myFollowing.length === 0 ? (
            <p className="muted">No users yet.</p>
          ) : (
            myFollowing.map((user) => {
              const isActive = Number(user.id) === Number(chatForm.target_user_id);
              return (
                <button
                  className={isActive ? "conversation-item active" : "conversation-item"}
                  key={user.id}
                  type="button"
                  onClick={() => onOpenChatWithUser(user)}
                >
                  <Avatar user={user} className="small" />
                  <span>
                    <strong>{userLabel(user)}</strong>
                    <small>Private message</small>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <ChatWindow
        currentUser={currentUser}
        activeUser={activeUser}
        activeName={activeName}
        chatForm={chatForm}
        chatMessages={chatMessages}
        chatHasMore={chatHasMore}
        chatHistoryLoading={chatHistoryLoading}
        loading={loading}
        onChatChange={onChatChange}
        onLoadChat={onLoadChat}
        onLoadMoreMessages={onLoadMoreMessages}
        onSendChat={onSendChat}
      />
    </section>
  );
}
