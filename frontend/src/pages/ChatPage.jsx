// Private messaging page: conversation sidebar + chat window.
import { Avatar } from "../components/common/Avatar";
import { ChatWindow } from "../components/chat/ChatWindow";
import { userLabel } from "../utils/helpers.jsx";

export function ChatPage({
  currentUser,
  myFollowing,
  privateConversations = [],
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
  const sidebarUsers = mergeSidebarUsers(currentUser, myFollowing, privateConversations);
  const activeUser = sidebarUsers.find((user) => Number(user.id) === Number(chatForm.target_user_id));
  const activeName = activeUser ? userLabel(activeUser) : chatForm.target_login || "Messages";
  const activeMessages = chatMessages.filter((message) => {
    if (!chatForm.target_user_id) {
      return false;
    }
    const targetID = Number(chatForm.target_user_id);
    return Number(message.sender_id) === targetID || Number(message.receiver_id) === targetID;
  });
  const latestMessageByUser = sidebarUsers.reduce((acc, user) => {
    if (user.latest_message || user.latest_message_at) {
      acc[user.id] = {
        content: user.latest_message,
        created_at: user.latest_message_at,
      };
    }

    const latest = chatMessages
      .filter((message) => Number(message.sender_id) === Number(user.id) || Number(message.receiver_id) === Number(user.id))
      .at(-1);
    if (latest) {
      acc[user.id] = latest;
    }
    return acc;
  }, {});

  return (
    <section className="messages-layout">
      <aside className="messages-sidebar">
        <div className="messages-sidebar-header">
          <div>
            <p className="eyebrow">Conversations</p>
            <h2>Messages</h2>
            <p>Your private conversations.</p>
          </div>
          <span className={isChatConnected ? "chat-badge online" : "chat-badge offline"}>
            {isChatConnected ? "Live" : "Offline"}
          </span>
        </div>

        <form className="message-search" onSubmit={onLoadChat}>
          <input
            name="target_login"
            value={chatForm.target_login}
            onChange={onChatChange}
            placeholder="Find by username or email"
          />
          <button className="primary-button" type="submit" disabled={loading}>Open</button>
        </form>

        <div className="conversation-list">
          {sidebarUsers.length === 0 ? (
            <div className="messages-empty-card">
              <strong>No users yet</strong>
              <p>Start a conversation by searching for a user.</p>
            </div>
          ) : (
            sidebarUsers.map((user) => {
              const isActive = Number(user.id) === Number(chatForm.target_user_id);
              const latestMessage = latestMessageByUser[user.id];
              return (
                <button
                  className={isActive ? "conversation-item active" : "conversation-item"}
                  key={user.id}
                  type="button"
                  onClick={() => onOpenChatWithUser(user)}
                >
                  <Avatar user={user} className="small" />
                  <span className="conversation-copy">
                    <span className="conversation-title-row">
                      <strong>{userLabel(user)}</strong>
                      {latestMessage ? <small>{formatConversationTime(latestMessage.created_at)}</small> : null}
                    </span>
                    <small>{latestMessage?.content || "Private message"}</small>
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
        chatMessages={activeMessages}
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

function mergeSidebarUsers(currentUser, followingUsers, conversations) {
  const currentUserID = Number(currentUser?.id);
  const byID = new Map();
  const orderedUsers = [];

  followingUsers.forEach((user) => {
    const userID = Number(user.id);
    if (!userID || userID === currentUserID || byID.has(userID)) {
      return;
    }

    byID.set(userID, user);
    orderedUsers.push(user);
  });

  conversations.forEach((conversation) => {
    const userID = Number(conversation.id);
    if (!userID || userID === currentUserID) {
      return;
    }

    const existing = byID.get(userID);
    const merged = existing ? { ...existing, ...conversation } : conversation;
    if (existing) {
      byID.set(userID, merged);
      const index = orderedUsers.findIndex((user) => Number(user.id) === userID);
      if (index >= 0) {
        orderedUsers[index] = merged;
      }
      return;
    }

    byID.set(userID, merged);
    orderedUsers.push(merged);
  });

  return orderedUsers;
}

function formatConversationTime(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
