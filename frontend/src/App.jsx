import { useEffect, useRef, useState } from "react";

import { useWebSocket } from "./hooks/useWebSocket";

const initialRegisterForm = {
  email: "",
  password: "",
  first_name: "",
  last_name: "",
  date_of_birth: "",
  avatar_url: "",
  avatar_file: null,
  nickname: "",
  about_me: "",
  is_private: false,
};

const initialLoginForm = {
  login: "",
  password: "",
};

const initialPostForm = {
  content: "",
  image_file: null,
  privacy: "public",
  selected_followers: "",
};

const initialChatForm = {
  target_login: "",
  target_user_id: "",
  content: "",
};

const initialGroupForm = {
  title: "",
  description: "",
};

const initialGroupEventForm = {
  title: "",
  description: "",
  event_time: "",
};

const initialGroupChatForm = {
  content: "",
};

const initialGroupPostForm = {
  content: "",
  image_file: null,
};

const REQUEST_TIMEOUT_MS = 12000;
const CHAT_PAGE_SIZE = 10;

const HIDDEN_STATUS_MESSAGES = new Set([
  "Checking current session...",
  "No active session.",
  "Session restored.",
  "Session is active.",
]);

const HIDDEN_STATUS_PREFIXES = ["Loaded ", "Opened ", "New message in ", "New private message received."];

function getCurrentPath() {
  return window.location.pathname || "/";
}

function displayName(user) {
  if (!user) {
    return "Unknown user";
  }
  return user.nickname || `${user.first_name} ${user.last_name}`.trim() || user.email || "Unknown user";
}

function initials(user) {
  if (!user) {
    return "?";
  }
  return `${user.first_name?.[0] || ""}${user.last_name?.[0] || ""}`.toUpperCase() || "?";
}

function Avatar({ user, className = "" }) {
  const classes = ["avatar", className].filter(Boolean).join(" ");
  return (
    <span className={classes}>
      {user?.avatar_url ? <img src={user.avatar_url} alt="" /> : initials(user)}
    </span>
  );
}

function userLabel(user) {
  if (!user) {
    return "Unknown user";
  }
  return user.nickname || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email || "Unknown user";
}

function shouldShowStatus(status) {
  if (!status) {
    return false;
  }
  if (HIDDEN_STATUS_MESSAGES.has(status)) {
    return false;
  }
  return !HIDDEN_STATUS_PREFIXES.some((prefix) => status.startsWith(prefix));
}

function postAuthorLabel(post, currentUser = null) {
  if (currentUser && Number(post.user_id) === Number(currentUser.id)) {
    return displayName(currentUser);
  }
  return post.author_name || post.nickname || post.email || "Unknown user";
}

function commentAuthorLabel(comment, currentUser = null) {
  if (currentUser && Number(comment.user_id) === Number(currentUser.id)) {
    return displayName(currentUser);
  }
  return comment.author_name || comment.nickname || comment.email || "Unknown user";
}

function postAvatarUser(post, currentUser) {
  if (currentUser && Number(post.user_id) === Number(currentUser.id)) {
    return currentUser;
  }
  return {
    first_name: postAuthorLabel(post, currentUser),
    avatar_url: post.avatar_url || post.author_avatar_url || "",
  };
}

function commentAvatarUser(comment, currentUser) {
  if (currentUser && Number(comment.user_id) === Number(currentUser.id)) {
    return currentUser;
  }
  return {
    first_name: commentAuthorLabel(comment, currentUser),
    avatar_url: comment.avatar_url || comment.author_avatar_url || "",
  };
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  const rawValue = String(value).trim();
  const normalizedValue = rawValue.replace(" ", "T");
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalizedValue);
  const looksLikeSQLTimestamp = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(rawValue);
  const date = new Date(
    looksLikeSQLTimestamp && !hasTimezone ? `${normalizedValue}Z` : normalizedValue,
  );
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const now = new Date();
  const diffSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffSeconds >= 0 && diffSeconds < 60) {
    return "Just now";
  }
  if (diffSeconds >= 0 && diffSeconds < 3600) {
    const minutes = Math.max(1, Math.floor(diffSeconds / 60));
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  }
  if (diffSeconds >= 0 && diffSeconds < 86400) {
    const hours = Math.max(1, Math.floor(diffSeconds / 3600));
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()
  ) {
    return "Yesterday";
  }

  const options =
    date.getFullYear() === now.getFullYear()
      ? { month: "short", day: "numeric" }
      : { month: "short", day: "numeric", year: "numeric" };
  return date.toLocaleDateString(undefined, options);
}

export default function App() {
  const [path, setPath] = useState(getCurrentPath);
  const [currentUser, setCurrentUser] = useState(null);
  const [myProfile, setMyProfile] = useState(null);
  const [editProfileForm, setEditProfileForm] = useState({
    first_name: "",
    last_name: "",
    nickname: "",
    about_me: "",
    avatar_url: "",
    avatar_file: null,
    is_private: false,
  });
  const [sessionReady, setSessionReady] = useState(false);
  const [status, setStatus] = useState("Checking current session...");
  const [loading, setLoading] = useState(false);
  const [registerForm, setRegisterForm] = useState(initialRegisterForm);
  const [loginForm, setLoginForm] = useState(initialLoginForm);
  const [postForm, setPostForm] = useState(initialPostForm);
  const [feed, setFeed] = useState([]);
  const [myPosts, setMyPosts] = useState([]);
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentLoading, setCommentLoading] = useState({});
  const [followTargetLogin, setFollowTargetLogin] = useState("");
  const [pendingRequests, setPendingRequests] = useState([]);
  const [myFollowers, setMyFollowers] = useState([]);
  const [myFollowing, setMyFollowing] = useState([]);
  const [viewedProfile, setViewedProfile] = useState(null);
  const [profileList, setProfileList] = useState([]);
  const [profileListLoading, setProfileListLoading] = useState(false);
  const [groups, setGroups] = useState([]);
  const [myGroups, setMyGroups] = useState([]);
  const [groupInvitations, setGroupInvitations] = useState([]);
  const [groupJoinRequests, setGroupJoinRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedGroupMembers, setSelectedGroupMembers] = useState([]);
  const [selectedGroupEvents, setSelectedGroupEvents] = useState([]);
  const [selectedGroupPosts, setSelectedGroupPosts] = useState([]);
  const [groupPostCommentsByPost, setGroupPostCommentsByPost] = useState({});
  const [groupPostOpenComments, setGroupPostOpenComments] = useState({});
  const [groupPostCommentDrafts, setGroupPostCommentDrafts] = useState({});
  const [groupPostCommentLoading, setGroupPostCommentLoading] = useState({});
  const [groupForm, setGroupForm] = useState(initialGroupForm);
  const [groupEventForm, setGroupEventForm] = useState(initialGroupEventForm);
  const [groupPostForm, setGroupPostForm] = useState(initialGroupPostForm);
  const [groupInviteLogin, setGroupInviteLogin] = useState("");
  const [groupMessages, setGroupMessages] = useState([]);
  const [groupChatForm, setGroupChatForm] = useState(initialGroupChatForm);
  const [chatForm, setChatForm] = useState(initialChatForm);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatHasMore, setChatHasMore] = useState(false);
  const [chatOffset, setChatOffset] = useState(0);
  const [chatHistoryLoading, setChatHistoryLoading] = useState(false);
  const [chatNotification, setChatNotification] = useState(null);
  const statusTimerRef = useRef(null);
  const notificationTimerRef = useRef(null);
  const visibleStatus = shouldShowStatus(status) ? status : "";
  const postDetailID = path.match(/^\/post\/(\d+)$/)?.[1] || "";
  const profileDetailID = path.match(/^\/people\/(\d+)$/)?.[1] || "";
  const profileListMatch = path.match(/^\/people\/(\d+)\/(followers|following)$/);
  const postDetail = postDetailID
    ? [...feed, ...myPosts].find((post) => Number(post.id) === Number(postDetailID))
    : null;

  const { isConnected: isChatConnected } = useWebSocket({
    enabled: Boolean(currentUser),
    onPrivateMessage: (msg) => {
      const incoming = msg.payload;
      if (!incoming || typeof incoming !== "object") {
        return;
      }

      const activeTargetID = Number(chatForm.target_user_id);
      const isOpenConversation =
        activeTargetID && [incoming.sender_id, incoming.receiver_id].includes(activeTargetID);

      showChatNotification(incoming);

      if (!isOpenConversation) {
        return;
      }

      setChatMessages((prev) => {
        if (prev.some((message) => message.id === incoming.id)) {
          return prev;
        }
        setChatOffset((offset) => offset + 1);
        return [...prev, incoming];
      });
      setStatus("New private message received.");
    },
    onGroupMessage: (msg) => {
      const incoming = msg.payload;
      const roomID = Number(msg.room_id ?? incoming?.group_id ?? 0);
      if (!incoming || typeof incoming !== "object" || !selectedGroup || roomID !== Number(selectedGroup.id)) {
        return;
      }

      setGroupMessages((prev) => {
        if (prev.some((message) => message.id === incoming.id)) {
          return prev;
        }
        return [...prev, incoming];
      });
      setStatus("New message in " + selectedGroup.title + ".");
    },
    onNotification: (msg) => {
      const incoming = msg.payload;
      if (!incoming || typeof incoming !== "object") {
        return;
      }

      setNotifications((prev) => {
        if (prev.some((notification) => notification.id === incoming.id)) {
          return prev;
        }
        return [incoming, ...prev];
      });
      if (!incoming.is_read) {
        setUnreadNotifications((count) => count + 1);
      }
      if (incoming.type === "follow_request") {
        void loadPendingFollowRequests();
      }
      if (incoming.type === "group_invitation") {
        void loadGroupInvitations();
      }
      if (incoming.type === "group_join_request") {
        void loadGroupJoinRequests();
      }
      setStatus("New notification.");
    },
    onSocialUpdate: (msg) => {
      const incoming = msg.payload;
      if (!incoming || typeof incoming !== "object" || !currentUser) {
        return;
      }

      void loadMyNetwork(currentUser.id);
      void loadFeed();
      void loadMyPosts(currentUser.id);
      if (profileDetailID) {
        void loadViewedProfile(profileDetailID);
      }
      if (profileListMatch) {
        void loadProfileList(profileListMatch[1], profileListMatch[2]);
      }
      if (incoming.action === "follow_request_accepted") {
        showTemporaryStatus("Follow request accepted.");
      } else if (incoming.action === "follow_request_rejected") {
        showTemporaryStatus("Follow request rejected.");
      }
    },
  });

  useEffect(() => {
    return () => {
      clearTimeout(notificationTimerRef.current);
      clearTimeout(statusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    clearTimeout(statusTimerRef.current);
    if (!visibleStatus) {
      return undefined;
    }

    statusTimerRef.current = setTimeout(() => {
      setStatus("");
    }, 3500);

    return () => clearTimeout(statusTimerRef.current);
  }, [visibleStatus]);

  useEffect(() => {
    const onPopState = () => {
      setPath(getCurrentPath());
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (!sessionReady) {
      return;
    }

    if (currentUser && (path === "/login" || path === "/register")) {
      navigate("/", true);
      return;
    }

    if (!currentUser && path !== "/login" && path !== "/register") {
      navigate("/login", true);
    }
  }, [currentUser, path, sessionReady]);

  useEffect(() => {
    if (currentUser) {
      void loadFeed();
      void loadMyNetwork(currentUser.id);
      void loadMyPosts(currentUser.id);
      void loadPendingFollowRequests();
      void loadGroups();
      void loadMyGroups();
      void loadGroupInvitations();
      void loadGroupJoinRequests();
      void loadNotifications();
    } else {
      clearTimeout(notificationTimerRef.current);
      setChatNotification(null);
      setFeed([]);
      setMyPosts([]);
      setMyFollowers([]);
      setMyFollowing([]);
      setViewedProfile(null);
      setProfileList([]);
      setProfileListLoading(false);
      setGroups([]);
      setMyGroups([]);
      setGroupInvitations([]);
      setGroupJoinRequests([]);
      setNotifications([]);
      setUnreadNotifications(0);
      setSelectedGroup(null);
      setSelectedGroupMembers([]);
      setSelectedGroupEvents([]);
      setSelectedGroupPosts([]);
      setGroupPostCommentsByPost({});
      setGroupPostOpenComments({});
      setGroupPostCommentDrafts({});
      setGroupPostCommentLoading({});
      setGroupMessages([]);
      setGroupChatForm(initialGroupChatForm);
      setGroupPostForm(initialGroupPostForm);
      setGroupForm(initialGroupForm);
      setGroupEventForm(initialGroupEventForm);
      setGroupInviteLogin("");
      setChatMessages([]);
      setChatHasMore(false);
      setChatOffset(0);
      setChatHistoryLoading(false);
      setChatForm(initialChatForm);
      setCommentsByPost({});
      setCommentDrafts({});
      setCommentLoading({});
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !sessionReady) {
      return;
    }

    if (profileDetailID) {
      void loadViewedProfile(profileDetailID);
      return;
    }

    setViewedProfile(null);
  }, [currentUser, sessionReady, profileDetailID]);

  useEffect(() => {
    if (!currentUser || !sessionReady || !profileListMatch) {
      return;
    }

    void loadProfileList(profileListMatch[1], profileListMatch[2]);
  }, [currentUser, sessionReady, path]);

  useEffect(() => {
    if (!myProfile) {
      return;
    }

    setEditProfileForm({
      first_name: myProfile.first_name || "",
      last_name: myProfile.last_name || "",
      nickname: myProfile.nickname || "",
      about_me: myProfile.about_me || "",
      avatar_url: myProfile.avatar_url || "",
      avatar_file: null,
      is_private: Boolean(myProfile.is_private),
    });
  }, [myProfile]);

  async function request(pathname, options = {}) {
    const isFormData = options.body instanceof FormData;
    const controller = new AbortController();
    const timeoutID = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response;
    try {
      response = await fetch(pathname, {
        method: options.method || "GET",
        headers: isFormData
          ? { ...(options.headers || {}) }
          : {
              "Content-Type": "application/json",
              ...(options.headers || {}),
            },
        body: isFormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
        credentials: "include",
        signal: controller.signal,
      });
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new Error("The request took too long. Please try again.");
      }
      throw new Error("We could not connect right now. Please try again.");
    } finally {
      window.clearTimeout(timeoutID);
    }

    const text = await response.text();
    let data = null;

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Expected JSON from ${pathname}, but received a non-JSON response.`);
      }
    }

    if (!response.ok) {
      throw new Error(data?.error || text || `Request failed with status ${response.status}`);
    }

    return data;
  }

  async function bootstrapSession() {
    try {
      const data = await request("/auth/me");
      setCurrentUser(data.user);
      await loadMyProfile();
      setStatus("Session restored.");
    } catch {
      setCurrentUser(null);
      setMyProfile(null);
      setStatus("No active session.");
    } finally {
      setSessionReady(true);
    }
  }

  async function loadMyProfile() {
    try {
      const data = await request("/profile/me");
      setMyProfile(data.profile || null);
    } catch {
      setMyProfile(null);
    }
  }

  async function resolveUser(login) {
    const value = login.trim();
    if (!value) {
      throw new Error("Enter a username or email first.");
    }

    const data = await request(`/users/lookup?login=${encodeURIComponent(value)}`);
    return data.user;
  }

  async function loadViewedProfile(userID) {
    try {
      const data = await request(`/profiles/${userID}`);
      setViewedProfile(data.profile || null);
    } catch (error) {
      setViewedProfile(null);
      setStatus(error.message);
    }
  }

  async function loadProfileList(userID, type) {
    setProfileListLoading(true);
    try {
      const data = await request(`/users/${userID}/${type}`);
      setProfileList(data[type] || []);
    } catch (error) {
      setProfileList([]);
      setStatus(error.message);
    } finally {
      setProfileListLoading(false);
    }
  }

  async function loadMyNetwork(userID) {
    const [followersData, followingData] = await Promise.all([
      request(`/users/${userID}/followers`),
      request(`/users/${userID}/following`),
    ]);
    setMyFollowers(followersData.followers || []);
    setMyFollowing(followingData.following || []);
  }

  function navigate(nextPath, replace = false) {
    const action = replace ? "replaceState" : "pushState";
    window.history[action]({}, "", nextPath);
    setPath(nextPath);
  }

  function senderNameForNotification(message) {
    const knownUsers = [...myFollowers, ...myFollowing];
    const sender = knownUsers.find((user) => Number(user.id) === Number(message.sender_id));
    if (sender) {
      return userLabel(sender);
    }
    if (Number(chatForm.target_user_id) === Number(message.sender_id) && chatForm.target_login) {
      return chatForm.target_login;
    }
    return "Unknown user";
  }

  function showChatNotification(message) {
    clearTimeout(notificationTimerRef.current);
    setChatNotification({
      id: `${message.id}-${Date.now()}`,
      sender: senderNameForNotification(message),
      content: message.content,
      senderID: message.sender_id,
    });

    notificationTimerRef.current = setTimeout(() => {
      setChatNotification(null);
    }, 4000);
  }

  function dismissChatNotification() {
    clearTimeout(notificationTimerRef.current);
    setChatNotification(null);
  }

  function showTemporaryStatus(message) {
    setStatus(message);
  }

  async function handleRegister(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      Object.entries(registerForm).forEach(([key, value]) => {
        if (key === "avatar_file") {
          if (value) {
            formData.append(key, value);
          }
          return;
        }
        formData.append(key, key === "is_private" ? String(Boolean(value)) : value ?? "");
      });

      const data = await request("/auth/register", {
        method: "POST",
        body: formData,
      });

      setStatus(data.message || "User registered successfully.");
      setRegisterForm(initialRegisterForm);
      navigate("/login");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const data = await request("/auth/login", {
        method: "POST",
        body: loginForm,
      });

      setCurrentUser(data.user || null);
      setStatus(data.message || "Login successful.");
      setLoginForm(initialLoginForm);
      navigate("/", true);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);

    try {
      const data = await request("/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setMyProfile(null);
      showTemporaryStatus(data.message || "Logout successful.");
      navigate("/login", true);
    } catch (error) {
      showTemporaryStatus(error.message || "Logout unsuccessful.");
    } finally {
      setLoading(false);
    }
  }

  async function loadFeed() {
    try {
      const data = await request("/feed");
      setFeed(Array.isArray(data) ? data : []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadMyPosts(userID) {
    try {
      const data = await request(`/users/${userID}/posts`);
      setMyPosts(Array.isArray(data) ? data : []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleCreatePost(event) {
    event.preventDefault();
    if (!postForm.content.trim() && !postForm.image_file) {
      setStatus("Post content or image is required.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("content", postForm.content.trim());
      formData.append("privacy", postForm.privacy);
      if (postForm.image_file) {
        formData.append("image", postForm.image_file);
      }

      if (postForm.privacy === "private") {
        const selectedFollowers = postForm.selected_followers
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean);

        if (selectedFollowers.length === 0) {
          throw new Error("Enter follower usernames or emails for selected-followers privacy.");
        }

        const selectedUsers = await Promise.all(selectedFollowers.map((login) => resolveUser(login)));
        formData.append("allowed_user_ids", selectedUsers.map((user) => user.id).join(","));
      }

      await request("/posts", {
        method: "POST",
        body: formData,
      });
      setPostForm(initialPostForm);
      setStatus("Post created.");
      await loadFeed();
      if (currentUser) {
        await loadMyPosts(currentUser.id);
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeletePost(postID) {
    setLoading(true);
    try {
      await request(`/posts/${postID}`, { method: "DELETE" });
      setStatus("Post deleted.");
      await loadFeed();
      if (currentUser) {
        await loadMyPosts(currentUser.id);
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadCommentsForPost(postID, options = {}) {
    const { silent = false } = options;

    setCommentLoading((prev) => ({
      ...prev,
      [postID]: true,
    }));

    try {
      const data = await request(`/posts/${postID}/comments`);
      setCommentsByPost((prev) => ({
        ...prev,
        [postID]: data.comments || [],
      }));
      if (!silent) {
        setStatus("Loaded comments.");
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setCommentLoading((prev) => ({
        ...prev,
        [postID]: false,
      }));
    }
  }

  async function handleInlineCommentCreate(postID, event) {
    event.preventDefault();
    const draft = commentDrafts[postID] || { content: "", image_file: null };

    if (!draft.content.trim() && !draft.image_file) {
      setStatus("Comment content or image is required.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("content", draft.content.trim());
      if (draft.image_file) {
        formData.append("image", draft.image_file);
      }
      const data = await request(`/posts/${postID}/comments`, {
        method: "POST",
        body: formData,
      });
      if (data.comment) {
        setCommentsByPost((prev) => ({
          ...prev,
          [postID]: [...(prev[postID] || []), data.comment],
        }));
      }
      setCommentDrafts((prev) => ({
        ...prev,
        [postID]: { content: "", image_file: null },
      }));
      setStatus("Comment created.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleFindProfile(event) {
    event.preventDefault();
    if (!followTargetLogin.trim()) {
      setStatus("Enter a username or email first.");
      return;
    }

    setLoading(true);
    try {
      const targetUser = await resolveUser(followTargetLogin);
      navigate(`/people/${targetUser.id}`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleFollowProfile(userID) {
    setLoading(true);
    try {
      const data = await request(`/follow/${userID}`, { method: "POST" });
      setStatus(data.message || "Follow request sent.");
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      await loadViewedProfile(userID);
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUnfollowProfile(userID) {
    setLoading(true);
    try {
      const data = await request(`/follow/${userID}`, { method: "DELETE" });
      setStatus(data.message || "Unfollowed successfully.");
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      await loadViewedProfile(userID);
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestDecision(requestID, action) {
    setLoading(true);
    try {
      const data = await request(`/follow-requests/${requestID}/${action}`, {
        method: "POST",
      });
      setStatus(data.message || `Request ${action}ed.`);
      await loadPendingFollowRequests();
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPendingFollowRequests() {
    try {
      const data = await request("/follow-requests");
      setPendingRequests(data.requests || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadPrivateChatPage(targetUserID, options = {}) {
    const { offset = 0, mode = "replace" } = options;
    const data = await request(
      `/messages/private/${targetUserID}?limit=${CHAT_PAGE_SIZE}&offset=${offset}`,
    );
    const messages = data.messages || [];

    setChatMessages((prev) => {
      if (mode !== "prepend") {
        return messages;
      }

      const existingIDs = new Set(prev.map((message) => message.id));
      return [...messages.filter((message) => !existingIDs.has(message.id)), ...prev];
    });
    setChatHasMore(Boolean(data.has_more));
    setChatOffset(offset + messages.length);

    return messages;
  }

  async function handleLoadChat(event) {
    event.preventDefault();
    if (!chatForm.target_login.trim()) {
      setStatus("Enter a username or email first.");
      return;
    }

    setLoading(true);
    try {
      const targetUser = await resolveUser(chatForm.target_login);
      await loadPrivateChatPage(targetUser.id);
      setChatForm((prev) => ({
        ...prev,
        target_user_id: String(targetUser.id),
        target_login: targetUser.nickname || targetUser.email,
      }));
      setStatus("Loaded private chat history.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadMorePrivateMessages() {
    if (!chatForm.target_user_id || !chatHasMore || chatHistoryLoading) {
      return;
    }

    setChatHistoryLoading(true);
    try {
      await loadPrivateChatPage(chatForm.target_user_id, {
        offset: chatOffset,
        mode: "prepend",
      });
    } catch (error) {
      setStatus(error.message);
    } finally {
      setChatHistoryLoading(false);
    }
  }

  async function handleSendChat(event) {
    event.preventDefault();
    if (!chatForm.target_login.trim() && !chatForm.target_user_id) {
      setStatus("Enter a target username or email first.");
      return;
    }
    if (!chatForm.content.trim()) {
      setStatus("Write a message before sending.");
      return;
    }

    setLoading(true);
    try {
      let targetUserID = chatForm.target_user_id;
      let targetLabel = chatForm.target_login;
      if (!targetUserID) {
        const targetUser = await resolveUser(chatForm.target_login);
        targetUserID = String(targetUser.id);
        targetLabel = targetUser.nickname || targetUser.email;
      }

      const data = await request(`/messages/private/${targetUserID}`, {
        method: "POST",
        body: { content: chatForm.content },
      });
      if (data.message) {
        setChatOffset((offset) => offset + 1);
        setChatMessages((prev) => [...prev, data.message]);
      }
      setChatForm((prev) => ({
        ...prev,
        target_user_id: targetUserID,
        target_login: targetLabel,
        content: "",
      }));
      setStatus("Private message sent.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateProfile(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("first_name", editProfileForm.first_name.trim());
      formData.append("last_name", editProfileForm.last_name.trim());
      formData.append("nickname", editProfileForm.nickname.trim());
      formData.append("about_me", editProfileForm.about_me.trim());
      formData.append("avatar_url", editProfileForm.avatar_url.trim());
      formData.append("is_private", String(Boolean(editProfileForm.is_private)));
      if (editProfileForm.avatar_file) {
        formData.append("avatar_file", editProfileForm.avatar_file);
      }

      const data = await request("/profile/me", {
        method: "PATCH",
        body: formData,
      });
      setStatus(data.message || "Profile updated.");
      if (data.profile) {
        setCurrentUser((prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            first_name: data.profile.first_name ?? prev.first_name,
            last_name: data.profile.last_name ?? prev.last_name,
            nickname: data.profile.nickname ?? prev.nickname,
            about_me: data.profile.about_me ?? prev.about_me,
            avatar_url: data.profile.avatar_url ?? prev.avatar_url,
            is_private: data.profile.is_private ?? prev.is_private,
          };
        });
      }
      await loadMyProfile();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadGroups() {
    try {
      const data = await request("/api/groups");
      setGroups(data.groups || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadMyGroups() {
    try {
      const data = await request("/api/groups/mine");
      setMyGroups(data.groups || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupInvitations() {
    try {
      const data = await request("/api/group-invitations");
      setGroupInvitations(data.invitations || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupJoinRequests() {
    try {
      const data = await request("/api/group-join-requests");
      setGroupJoinRequests(data.requests || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupMessages(groupID) {
    try {
      const data = await request("/api/groups/" + groupID + "/messages");
      setGroupMessages(data.messages || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupPosts(groupID) {
    try {
      const data = await request("/api/groups/" + groupID + "/posts");
      setSelectedGroupPosts(data.posts || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupPostComments(postID, options = {}) {
    const { silent = false } = options;
    setGroupPostCommentLoading((prev) => ({ ...prev, [postID]: true }));
    try {
      const data = await request("/api/group-posts/" + postID + "/comments");
      setGroupPostCommentsByPost((prev) => ({ ...prev, [postID]: data.comments || [] }));
      if (!silent) {
        setStatus("Loaded group post comments.");
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setGroupPostCommentLoading((prev) => ({ ...prev, [postID]: false }));
    }
  }

  async function loadNotifications() {
    try {
      const data = await request("/api/notifications");
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unread_count || 0);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleMarkNotificationRead(notificationID) {
    setLoading(true);
    try {
      const data = await request("/api/notifications/" + notificationID + "/read", { method: "POST" });
      await loadNotifications();
      setStatus(data.message || "Notification marked as read.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleMarkAllNotificationsRead() {
    setLoading(true);
    try {
      const data = await request("/api/notifications/read-all", { method: "POST" });
      await loadNotifications();
      setStatus(data.message || "All notifications marked as read.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function openGroup(groupID) {
    setLoading(true);
    try {
      const groupData = await request("/api/groups/" + groupID);
      setSelectedGroup(groupData.group || null);

      const membersData = await request("/api/groups/" + groupID + "/members");
      setSelectedGroupMembers(membersData.members || []);

      if (groupData.group?.is_member) {
        const eventsData = await request("/api/groups/" + groupID + "/events");
        setSelectedGroupEvents(eventsData.events || []);
        await Promise.all([loadGroupMessages(groupID), loadGroupPosts(groupID)]);
      } else {
        setSelectedGroupEvents([]);
        setSelectedGroupPosts([]);
        setGroupMessages([]);
      }

      setStatus("Opened group " + (groupData.group?.title || "") + ".");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGroup(event) {
    event.preventDefault();
    if (!groupForm.title.trim()) {
      setStatus("Group title is required.");
      return;
    }

    setLoading(true);
    try {
      const data = await request("/api/groups", {
        method: "POST",
        body: {
          title: groupForm.title,
          description: groupForm.description,
        },
      });
      setGroupForm(initialGroupForm);
      await Promise.all([loadGroups(), loadMyGroups()]);
      if (data.group?.id) {
        await openGroup(data.group.id);
      }
      setStatus(data.message || "Group created.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestJoinGroup(groupID) {
    setLoading(true);
    try {
      const data = await request("/api/groups/" + groupID + "/join-requests", { method: "POST" });
      await loadGroups();
      await loadGroupJoinRequests();
      setStatus(data.message || "Join request sent.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleInviteToGroup(event) {
    event.preventDefault();
    if (!selectedGroup?.id) {
      setStatus("Open a group first.");
      return;
    }
    if (!groupInviteLogin.trim()) {
      setStatus("Enter a username or email to invite.");
      return;
    }

    setLoading(true);
    try {
      const targetUser = await resolveUser(groupInviteLogin);
      const data = await request("/api/groups/" + selectedGroup.id + "/invite", {
        method: "POST",
        body: { invited_user_id: targetUser.id },
      });
      setGroupInviteLogin("");
      setStatus(data.message || "Group invitation sent.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGroupInvitationDecision(invitationID, action) {
    setLoading(true);
    try {
      const data = await request("/api/group-invitations/" + invitationID + "/" + action, { method: "POST" });
      await Promise.all([loadGroupInvitations(), loadGroups(), loadMyGroups()]);
      if (selectedGroup?.id) {
        await openGroup(selectedGroup.id);
      }
      setStatus(data.message || "Invitation updated.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGroupJoinRequestDecision(requestID, action) {
    setLoading(true);
    try {
      const data = await request("/api/group-join-requests/" + requestID + "/" + action, { method: "POST" });
      await Promise.all([loadGroupJoinRequests(), loadGroups(), loadMyGroups()]);
      if (selectedGroup?.id) {
        await openGroup(selectedGroup.id);
      }
      setStatus(data.message || "Join request updated.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGroupEvent(event) {
    event.preventDefault();
    if (!selectedGroup?.id) {
      setStatus("Open a group first.");
      return;
    }
    if (!groupEventForm.title.trim() || !groupEventForm.event_time.trim()) {
      setStatus("Event title and time are required.");
      return;
    }

    setLoading(true);
    try {
      const data = await request("/api/groups/" + selectedGroup.id + "/events", {
        method: "POST",
        body: groupEventForm,
      });
      setGroupEventForm(initialGroupEventForm);
      await openGroup(selectedGroup.id);
      setStatus(data.message || "Group event created.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGroupPost(event) {
    event.preventDefault();
    if (!selectedGroup?.id) {
      setStatus("Open a group first.");
      return;
    }
    if (!groupPostForm.content.trim() && !groupPostForm.image_file) {
      setStatus("Group post content or image is required.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("content", groupPostForm.content.trim());
      if (groupPostForm.image_file) {
        formData.append("image", groupPostForm.image_file);
      }
      const data = await request("/api/groups/" + selectedGroup.id + "/posts", {
        method: "POST",
        body: formData,
      });
      if (data.post) {
        setSelectedGroupPosts((prev) => [data.post, ...prev]);
      } else {
        await loadGroupPosts(selectedGroup.id);
      }
      setGroupPostForm(initialGroupPostForm);
      setStatus("Group post created.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteGroupPost(postID) {
    setLoading(true);
    try {
      await request("/api/group-posts/" + postID, { method: "DELETE" });
      setSelectedGroupPosts((prev) => prev.filter((post) => Number(post.id) !== Number(postID)));
      setStatus("Group post deleted.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleGroupPostComments(postID) {
    const isOpen = Boolean(groupPostOpenComments[postID]);
    if (isOpen) {
      setGroupPostOpenComments((prev) => ({ ...prev, [postID]: false }));
      return;
    }
    setGroupPostOpenComments((prev) => ({ ...prev, [postID]: true }));
    if (!groupPostCommentsByPost[postID]) {
      await loadGroupPostComments(postID, { silent: true });
    }
  }

  async function handleCreateGroupPostComment(postID, event) {
    event.preventDefault();
    const draft = groupPostCommentDrafts[postID] || { content: "", image_file: null };
    if (!draft.content.trim() && !draft.image_file) {
      setStatus("Comment content or image is required.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("content", draft.content.trim());
      if (draft.image_file) {
        formData.append("image", draft.image_file);
      }
      const data = await request("/api/group-posts/" + postID + "/comments", {
        method: "POST",
        body: formData,
      });
      if (data.comment) {
        setGroupPostCommentsByPost((prev) => ({ ...prev, [postID]: [...(prev[postID] || []), data.comment] }));
      }
      setGroupPostCommentDrafts((prev) => ({ ...prev, [postID]: { content: "", image_file: null } }));
      setGroupPostOpenComments((prev) => ({ ...prev, [postID]: true }));
      setStatus("Group post comment created.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleEventResponse(eventID, response) {
    setLoading(true);
    try {
      const data = await request("/api/group-events/" + eventID + "/respond", {
        method: "POST",
        body: { response },
      });
      if (selectedGroup?.id) {
        await openGroup(selectedGroup.id);
      }
      setStatus(data.message || "Event response saved.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendGroupMessage(event) {
    event.preventDefault();
    if (!selectedGroup?.id) {
      setStatus("Open a group first.");
      return;
    }
    if (!groupChatForm.content.trim()) {
      setStatus("Write a group message before sending.");
      return;
    }

    setLoading(true);
    try {
      const data = await request("/api/groups/" + selectedGroup.id + "/messages", {
        method: "POST",
        body: { content: groupChatForm.content },
      });
      if (data.message) {
        setGroupMessages((prev) => [...prev, data.message]);
      }
      setGroupChatForm(initialGroupChatForm);
      setStatus("Group message sent.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  function updateGroupFormField(event) {
    const { name, value } = event.target;
    setGroupForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function updateGroupEventField(event) {
    const { name, value } = event.target;
    setGroupEventForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function updateGroupPostField(event) {
    const { name, value, files, type } = event.target;
    setGroupPostForm((prev) => ({
      ...prev,
      [name]: type === "file" ? files?.[0] || null : value,
    }));
  }

  function updateGroupPostCommentDraft(postID, event) {
    const { name, value, files, type } = event.target;
    setGroupPostCommentDrafts((prev) => ({
      ...prev,
      [postID]: {
        ...(prev[postID] || { content: "", image_file: null }),
        [name]: type === "file" ? files?.[0] || null : value,
      },
    }));
  }

  function updateGroupChatField(event) {
    const { name, value } = event.target;
    setGroupChatForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function updateRegisterField(event) {
    const { name, value, type, checked, files } = event.target;
    setRegisterForm((prev) => ({
      ...prev,
      [name]: type === "file" ? files?.[0] || null : type === "checkbox" ? checked : value,
    }));
  }

  function updateLoginField(event) {
    const { name, value } = event.target;
    setLoginForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function updatePostField(event) {
    const { name, value, files, type } = event.target;
    setPostForm((prev) => ({
      ...prev,
      [name]: type === "file" ? files?.[0] || null : value,
    }));
  }

  function updateCommentDraft(postID, event) {
    const { name, value, files, type } = event.target;
    setCommentDrafts((prev) => ({
      ...prev,
      [postID]: {
        ...(prev[postID] || { content: "", image_file: null }),
        [name]: type === "file" ? files?.[0] || null : value,
      },
    }));
  }

  function updateChatField(event) {
    const { name, value } = event.target;
    if (name === "target_login") {
      setChatMessages([]);
      setChatHasMore(false);
      setChatOffset(0);
    }
    setChatForm((prev) => ({
      ...prev,
      target_user_id: name === "target_login" ? "" : prev.target_user_id,
      [name]: value,
    }));
  }

  function updateEditProfileField(event) {
    const { name, value, checked, files, type } = event.target;
    setEditProfileForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "file" ? files?.[0] || null : value,
    }));
  }

  async function openChatWithUser(user) {
    setLoading(true);
    try {
      await loadPrivateChatPage(user.id);
      setChatForm((prev) => ({
        ...prev,
        target_user_id: String(user.id),
        target_login: user.nickname || user.email,
      }));
      setStatus(`Opened chat with ${user.nickname || user.email}.`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  if (!sessionReady) {
    return (
      <main className="auth-shell">
        <section className="auth-card loading-card">
          <p className="eyebrow">Circle</p>
          <h1>Loading</h1>
        </section>
      </main>
    );
  }

  return (
    <main className={currentUser ? "app-shell" : "auth-shell"}>
      {chatNotification ? (
        <ChatNotification notification={chatNotification} onDismiss={dismissChatNotification} />
      ) : null}
      {visibleStatus ? <StatusPill status={visibleStatus} /> : null}

      {currentUser ? (
        <header className="app-header">
          <button className="brand" type="button" onClick={() => navigate("/")}>
            Circle
          </button>
          <nav className="top-nav">
            <button
              className={path === "/" ? "top-nav-item active" : "top-nav-item"}
              type="button"
              onClick={() => navigate("/")}
            >
              Home
            </button>
            <button
              className={path === "/profile" ? "top-nav-item active" : "top-nav-item"}
              type="button"
              onClick={() => navigate("/profile")}
            >
              Profile
            </button>
            <button
              className={path === "/groups" ? "top-nav-item active" : "top-nav-item"}
              type="button"
              onClick={() => navigate("/groups")}
            >
              Groups
            </button>
            <button
              className={path === "/messages" ? "top-nav-item active" : "top-nav-item"}
              type="button"
              onClick={() => navigate("/messages")}
            >
              Messages
            </button>
            <button
              className={path === "/notifications" ? "top-nav-item active nav-with-count" : "top-nav-item nav-with-count"}
              type="button"
              onClick={() => navigate("/notifications")}
            >
              Notifications
              {unreadNotifications > 0 ? <span className="nav-count">{unreadNotifications}</span> : null}
            </button>
          </nav>
          <div className="header-profile">
            <Avatar user={currentUser} className="small" />
            <span>{displayName(currentUser)}</span>
            <button className="ghost-button" onClick={handleLogout} disabled={loading} type="button">
              Logout
            </button>
          </div>
        </header>
      ) : null}

      {!currentUser ? (
        <section className="auth-panel auth-panel-centered">
            <div className="auth-tabs">
              <button
                className={path === "/login" ? "auth-tab active" : "auth-tab"}
                type="button"
                onClick={() => navigate("/login")}
              >
                Login
              </button>
              <button
                className={path === "/register" ? "auth-tab active" : "auth-tab"}
                type="button"
                onClick={() => navigate("/register")}
              >
                Register
              </button>
            </div>

            {path === "/register" ? (
              <RegisterPage
                form={registerForm}
                loading={loading}
                onChange={updateRegisterField}
                onSubmit={handleRegister}
                onGoLogin={() => navigate("/login")}
              />
            ) : (
              <LoginPage
                form={loginForm}
                loading={loading}
                onChange={updateLoginField}
                onSubmit={handleLogin}
                onGoRegister={() => navigate("/register")}
              />
            )}
        </section>
      ) : path === "/profile" ? (
        <ProfilePage
          currentUser={currentUser}
          myProfile={myProfile}
          myPosts={myPosts}
          myFollowers={myFollowers}
          myFollowing={myFollowing}
          editProfileForm={editProfileForm}
          loading={loading}
          onEditProfileField={updateEditProfileField}
          onUpdateProfile={handleUpdateProfile}
          onDeletePost={handleDeletePost}
          onOpenPost={(postID) => navigate(`/post/${postID}`)}
          onOpenFollowers={(userID) => navigate(`/people/${userID}/followers`)}
          onOpenFollowing={(userID) => navigate(`/people/${userID}/following`)}
        />
      ) : profileListMatch ? (
        <ProfileListPage
          currentUser={currentUser}
          title={profileListMatch[2] === "followers" ? "Followers" : "Following"}
          users={profileList}
          loading={profileListLoading}
          onBack={() => navigate(`/people/${profileListMatch[1]}`)}
          onOpenProfile={(userID) => navigate(`/people/${userID}`)}
        />
      ) : path === "/groups" ? (
        <GroupsPage
          currentUser={currentUser}
          myFollowers={myFollowers}
          myFollowing={myFollowing}
          groups={groups}
          myGroups={myGroups}
          groupInvitations={groupInvitations}
          groupJoinRequests={groupJoinRequests}
          selectedGroup={selectedGroup}
          selectedGroupMembers={selectedGroupMembers}
          selectedGroupEvents={selectedGroupEvents}
          selectedGroupPosts={selectedGroupPosts}
          groupPostCommentsByPost={groupPostCommentsByPost}
          groupPostOpenComments={groupPostOpenComments}
          groupPostCommentDrafts={groupPostCommentDrafts}
          groupPostCommentLoading={groupPostCommentLoading}
          groupMessages={groupMessages}
          groupForm={groupForm}
          groupEventForm={groupEventForm}
          groupPostForm={groupPostForm}
          groupChatForm={groupChatForm}
          groupInviteLogin={groupInviteLogin}
          loading={loading}
          onGroupFormChange={updateGroupFormField}
          onGroupEventChange={updateGroupEventField}
          onGroupPostChange={updateGroupPostField}
          onGroupPostCommentDraftChange={updateGroupPostCommentDraft}
          onGroupChatChange={updateGroupChatField}
          onGroupInviteLoginChange={setGroupInviteLogin}
          onCreateGroup={handleCreateGroup}
          onOpenGroup={openGroup}
          onRequestJoin={handleRequestJoinGroup}
          onInviteUser={handleInviteToGroup}
          onInvitationDecision={handleGroupInvitationDecision}
          onJoinRequestDecision={handleGroupJoinRequestDecision}
          onCreateEvent={handleCreateGroupEvent}
          onCreateGroupPost={handleCreateGroupPost}
          onDeleteGroupPost={handleDeleteGroupPost}
          onToggleGroupPostComments={toggleGroupPostComments}
          onCreateGroupPostComment={handleCreateGroupPostComment}
          onRespondEvent={handleEventResponse}
          onSendGroupChat={handleSendGroupMessage}
          onOpenFollowers={(userID) => navigate(`/people/${userID}/followers`)}
          onOpenFollowing={(userID) => navigate(`/people/${userID}/following`)}
        />
      ) : path === "/messages" ? (
        <MessagesPage
          currentUser={currentUser}
          myFollowing={myFollowing}
          chatForm={chatForm}
          chatMessages={chatMessages}
          chatHasMore={chatHasMore}
          chatHistoryLoading={chatHistoryLoading}
          isChatConnected={isChatConnected}
          loading={loading}
          onChatChange={updateChatField}
          onLoadChat={handleLoadChat}
          onLoadMoreMessages={loadMorePrivateMessages}
          onSendChat={handleSendChat}
          onOpenChatWithUser={openChatWithUser}
        />
      ) : profileDetailID ? (
        <PublicProfilePage
          currentUser={currentUser}
          profile={viewedProfile}
          loading={loading}
          onBack={() => navigate("/")}
          onFollow={handleFollowProfile}
          onUnfollow={handleUnfollowProfile}
          onOpenFollowers={(userID) => navigate(`/people/${userID}/followers`)}
          onOpenFollowing={(userID) => navigate(`/people/${userID}/following`)}
        />
      ) : postDetailID ? (
        <PostDetailPage
          post={postDetail}
          postID={postDetailID}
          currentUser={currentUser}
          loading={loading}
          comments={commentsByPost[postDetailID] || []}
          draft={commentDrafts[postDetailID] || { content: "", image_file: null }}
          commentsLoading={Boolean(commentLoading[postDetailID])}
          onBack={() => navigate("/")}
          onDeletePost={handleDeletePost}
          onDraftChange={updateCommentDraft}
          onLoadComments={loadCommentsForPost}
          onSubmitComment={handleInlineCommentCreate}
        />
      ) : path === "/notifications" ? (
        <NotificationsPage
          notifications={notifications}
          unreadNotifications={unreadNotifications}
          loading={loading}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
        />
      ) : (
        <HomePage
          currentUser={currentUser}
          postForm={postForm}
          feed={feed}
          followTargetLogin={followTargetLogin}
          pendingRequests={pendingRequests}
          myFollowers={myFollowers}
          myFollowing={myFollowing}
          loading={loading}
          onPostChange={updatePostField}
          onCreatePost={handleCreatePost}
          onDeletePost={handleDeletePost}
          onOpenPost={(postID) => navigate(`/post/${postID}`)}
          onOpenFollowers={(userID) => navigate(`/people/${userID}/followers`)}
          onOpenFollowing={(userID) => navigate(`/people/${userID}/following`)}
          onFollowTargetChange={setFollowTargetLogin}
          onFindProfile={handleFindProfile}
          onRequestDecision={handleRequestDecision}
          onOpenProfile={(userID) => navigate(`/people/${userID}`)}
        />
      )}
    </main>
  );
}

function NotificationsPage({
  notifications,
  unreadNotifications,
  loading,
  onMarkRead,
  onMarkAllRead,
}) {
  const unreadItems = notifications.filter((notification) => !notification.is_read);

  return (
    <section className="center-layout notifications-layout">
      <section className="feed-column">
        <article className="side-card notifications-panel">
          <div className="notification-header">
            <div>
              <p className="eyebrow">Activity</p>
              <h2>Notifications</h2>
              <p className="muted">
                {unreadNotifications > 0 ? `${unreadNotifications} unread` : "All caught up"}
              </p>
            </div>
            {unreadItems.length > 0 ? (
          <button className="primary-button" type="button" onClick={onMarkAllRead} disabled={loading}>
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="notification-stack">
            {notifications.length === 0 ? (
              <p className="muted">No notifications yet.</p>
            ) : (
              notifications.map((notification) => (
                <article
                  className={notification.is_read ? "notification-card" : "notification-card unread"}
                  key={notification.id}
                >
                  <div className="notification-row">
                    <span className="notification-icon" aria-hidden="true" />
                    <div>
                      <h3>{notification.title}</h3>
                      <p>{notification.message}</p>
                      <div className="notification-meta">
                        <span>{notification.actor_name || "System"}</span>
                        <span>{formatDate(notification.created_at)}</span>
                        <span>{notification.type}</span>
                      </div>
                    </div>
                    {!notification.is_read ? <span className="unread-dot" /> : null}
                  </div>
                  {!notification.is_read ? (
                    <button className="ghost-button" type="button" onClick={() => onMarkRead(notification.id)} disabled={loading}>
                      Mark as read
                    </button>
                  ) : null}
                </article>
              ))
            )}
          </div>
        </article>
      </section>
    </section>
  );
}

function MessagesPage({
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
  const threadRef = useRef(null);
  const previousScrollHeightRef = useRef(0);
  const loadingOlderRef = useRef(false);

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

      <section className="messages-panel">
        <header className="messages-header">
          <Avatar user={activeUser || currentUser} />
          <div>
            <h2>{activeName}</h2>
            <p className="muted">
              {chatForm.target_user_id ? "Private conversation" : "Choose someone you follow to start chatting."}
            </p>
          </div>
        </header>

        <form className="message-search" onSubmit={onLoadChat}>
          <input
            name="target_login"
            value={chatForm.target_login}
            onChange={onChatChange}
            placeholder="Find by username or email"
          />
          <button className="primary-button" type="submit" disabled={loading}>Open</button>
        </form>

        <div className="chat-thread messages-thread" ref={threadRef} onScroll={handleThreadScroll}>
          {chatHistoryLoading ? <p className="muted load-more-note">Loading older messages...</p> : null}
          {!chatHistoryLoading && chatHasMore ? <p className="muted load-more-note">Scroll up for older messages</p> : null}
          {chatMessages.length === 0 ? (
            <p className="muted">No messages yet.</p>
          ) : (
            chatMessages.map((message) => {
              const isIncoming = message.sender_id === Number(chatForm.target_user_id);
              return (
                <div className={isIncoming ? "chat-message incoming" : "chat-message outgoing"} key={message.id}>
                  <strong>{isIncoming ? activeName : "You"}</strong>
                  <p>{message.content}</p>
                  <span>{formatDate(message.created_at)}</span>
                </div>
              );
            })
          )}
        </div>

        <form className="message-composer" onSubmit={onSendChat}>
          <textarea
            name="content"
            value={chatForm.content}
            onChange={onChatChange}
            rows="3"
            placeholder="Write a message"
          />
          <button className="primary-button" type="submit" disabled={loading || !chatForm.target_user_id}>Send</button>
        </form>
      </section>
    </section>
  );
}

function PostDetailPage({
  post,
  postID,
  currentUser,
  loading,
  comments,
  draft,
  commentsLoading,
  onBack,
  onDeletePost,
  onDraftChange,
  onLoadComments,
  onSubmitComment,
}) {
  useEffect(() => {
    void onLoadComments(postID, { silent: true });
  }, [postID]);

  if (!post) {
    return (
      <section className="center-layout post-detail-layout">
        <article className="empty-feed">
          <h3>No posts yet.</h3>
          <button className="ghost-button" type="button" onClick={onBack}>
            Back to feed
          </button>
        </article>
      </section>
    );
  }

  return (
    <section className="center-layout post-detail-layout">
      <button className="text-button post-detail-back" type="button" onClick={onBack}>
        Back to feed
      </button>
      <article className="post-card post-detail-card">
        <header className="post-header">
          <Avatar user={postAvatarUser(post, currentUser)} className="small" />
          <div>
            <strong>{postAuthorLabel(post, currentUser)}</strong>
            <p>{formatDate(post.created_at)} - {post.privacy || "Public post"}</p>
          </div>
        </header>
        <p className="post-content">{post.content}</p>
        {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
        <footer className="post-footer post-actions">
          <span>{post.privacy || "Public post"}</span>
          {post.user_id === currentUser.id ? (
            <button
              className="text-button danger"
              type="button"
              onClick={() => onDeletePost(post.id)}
              disabled={loading}
            >
              Delete
            </button>
          ) : null}
        </footer>
        {commentsLoading ? <p className="muted">Loading...</p> : null}
        <PostComments
          postID={post.id}
          comments={comments}
          currentUser={currentUser}
          draft={draft}
          loading={loading}
          onDraftChange={onDraftChange}
          onSubmit={onSubmitComment}
        />
      </article>
    </section>
  );
}

function PublicProfilePage({
  currentUser,
  profile,
  loading,
  onBack,
  onFollow,
  onUnfollow,
  onOpenFollowers,
  onOpenFollowing,
}) {
  if (!profile) {
    return (
      <section className="center-layout">
        <article className="empty-feed">
          <h3>Profile not found.</h3>
          <button className="ghost-button" type="button" onClick={onBack}>
            Back
          </button>
        </article>
      </section>
    );
  }

  const isSelf = Number(profile.id) === Number(currentUser.id);
  const canFollow = !isSelf && profile.relationship === "none";
  const canUnfollow = !isSelf && profile.relationship === "following";
  const isRequested = !isSelf && profile.relationship === "requested";
  const canOpenNetwork = Boolean(profile.can_view_private);

  return (
    <section className="center-layout public-profile-layout">
      <button className="text-button post-detail-back" type="button" onClick={onBack}>
        Back
      </button>
      <article className="profile-card public-profile-card">
        <div className="cover" />
        <div className="profile-body">
          <div className="profile-main">
            <Avatar user={profile} className="profile-avatar" />
            <div>
              <h2>{displayName(profile)}</h2>
              <span className="visibility-pill">{profile.is_private ? "Private profile" : "Public profile"}</span>
            </div>
          </div>

          {profile.can_view_private ? (
            <>
              <p className="profile-bio">{profile.about_me || "No bio yet."}</p>
              <dl className="profile-meta profile-details public-profile-details">
                <div>
                  <dt>First Name</dt>
                  <dd>{profile.first_name}</dd>
                </div>
                <div>
                  <dt>Last Name</dt>
                  <dd>{profile.last_name}</dd>
                </div>
                <div>
                  <dt>Nickname</dt>
                  <dd>{profile.nickname || "N/A"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Date Of Birth</dt>
                  <dd>{profile.date_of_birth}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="profile-bio">This profile is private.</p>
          )}

          <dl className="profile-meta">
            <button type="button" onClick={() => onOpenFollowers(profile.id)} disabled={!canOpenNetwork}>
              <dt>Followers</dt>
              <dd>{profile.followers_count ?? 0}</dd>
            </button>
            <button type="button" onClick={() => onOpenFollowing(profile.id)} disabled={!canOpenNetwork}>
              <dt>Following</dt>
              <dd>{profile.following_count ?? 0}</dd>
            </button>
          </dl>

          <div className="button-row">
            {canFollow ? (
              <button className="primary-button" type="button" onClick={() => onFollow(profile.id)} disabled={loading}>
                {profile.is_private ? "Send follow request" : "Follow"}
              </button>
            ) : null}
            {canUnfollow ? (
              <button className="ghost-button" type="button" onClick={() => onUnfollow(profile.id)} disabled={loading}>
                Unfollow
              </button>
            ) : null}
            {isRequested ? <span className="event-response">Request sent</span> : null}
          </div>
        </div>
      </article>
    </section>
  );
}

function ProfileListPage({ currentUser, title, users, loading, onBack, onOpenProfile }) {
  return (
    <section className="center-layout profile-list-page">
      <button className="text-button post-detail-back" type="button" onClick={onBack}>
        Back to profile
      </button>
      <article className="side-card">
        <div className="feed-header">
          <div>
            <p className="eyebrow">People</p>
            <h2>{title}</h2>
          </div>
        </div>
        <div className="profile-list">
          {loading ? <p className="muted">Loading...</p> : null}
          {!loading && users.length === 0 ? <p className="muted">No users yet.</p> : null}
          {users.map((user) => (
            <button className="profile-list-item" type="button" key={user.id} onClick={() => onOpenProfile(user.id)}>
              <Avatar user={user} className="small" />
              <span>
                <strong>{userLabel(user)}</strong>
                <small>{Number(user.id) === Number(currentUser.id) ? "You" : user.is_private ? "Private profile" : "Public profile"}</small>
              </span>
            </button>
          ))}
        </div>
      </article>
    </section>
  );
}

function ProfilePage({
  currentUser,
  myProfile,
  myPosts,
  myFollowers,
  myFollowing,
  editProfileForm,
  loading,
  onEditProfileField,
  onUpdateProfile,
  onDeletePost,
  onOpenPost,
  onOpenFollowers,
  onOpenFollowing,
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard
          user={currentUser}
          followersCount={myFollowers.length}
          followingCount={myFollowing.length}
          onOpenFollowers={() => onOpenFollowers(currentUser.id)}
          onOpenFollowing={() => onOpenFollowing(currentUser.id)}
        />
      </aside>

      <section className="feed-column">
        <PageHero
          eyebrow="Profile"
          title={displayName(currentUser)}
          subtitle={currentUser.about_me || "Your profile is the public face of your account across feed, follow flow, and groups."}
          stats={[
            { label: "Posts", value: myPosts.length },
            { label: "Followers", value: myFollowers.length },
            { label: "Following", value: myFollowing.length },
          ]}
        />
        <article className="side-card">
          <div className="feed-header">
            <h2>Profile details</h2>
            <button className="ghost-button" type="button" onClick={() => setIsEditOpen(true)}>
              Edit Profile
            </button>
          </div>
          <dl className="profile-meta profile-details">
            <div>
              <dt>First Name</dt>
              <dd>{currentUser.first_name}</dd>
            </div>
            <div>
              <dt>Last Name</dt>
              <dd>{currentUser.last_name}</dd>
            </div>
            <div>
              <dt>Nickname</dt>
              <dd>{currentUser.nickname || "N/A"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{currentUser.email}</dd>
            </div>
            <div>
              <dt>Date Of Birth</dt>
              <dd>{currentUser.date_of_birth}</dd>
            </div>
            <div>
              <dt>About</dt>
              <dd>{currentUser.about_me || "No bio yet."}</dd>
            </div>
            <div>
              <dt>Visibility</dt>
              <dd>{myProfile?.is_private ? "Private" : "Public"}</dd>
            </div>
          </dl>
        </article>

        {isEditOpen ? (
          <div className="edit-modal-backdrop" onClick={() => setIsEditOpen(false)}>
            <form
              className="edit-modal composer-card"
              onClick={(event) => event.stopPropagation()}
              onSubmit={async (event) => {
                await onUpdateProfile(event);
                setIsEditOpen(false);
              }}
            >
              <div className="feed-header">
                <h3>Edit Profile</h3>
                <button className="ghost-button" type="button" onClick={() => setIsEditOpen(false)}>
                  Close
                </button>
              </div>
              <div className="form-grid">
                <label>
                  First Name
                  <input
                    name="first_name"
                    value={editProfileForm.first_name}
                    onChange={onEditProfileField}
                    required
                  />
                </label>
                <label>
                  Last Name
                  <input
                    name="last_name"
                    value={editProfileForm.last_name}
                    onChange={onEditProfileField}
                    required
                  />
                </label>
                <label>
                  Nickname
                  <input
                    name="nickname"
                    value={editProfileForm.nickname}
                    onChange={onEditProfileField}
                  />
                </label>
                <label>
                  Profile photo
                  <input
                    name="avatar_file"
                    type="file"
                    accept="image/jpeg,image/png,image/gif"
                    onChange={onEditProfileField}
                  />
                </label>
                <label>
                  Photo URL
                  <input
                    name="avatar_url"
                    value={editProfileForm.avatar_url}
                    onChange={onEditProfileField}
                    placeholder="https://..."
                  />
                </label>
              </div>
              {editProfileForm.avatar_file ? (
                <p className="inline-note">Selected: {editProfileForm.avatar_file.name}</p>
              ) : null}
              <label>
                About Me
                <textarea
                  name="about_me"
                  value={editProfileForm.about_me}
                  onChange={onEditProfileField}
                  rows="3"
                />
              </label>
              <label className="switch-row">
                <input
                  name="is_private"
                  type="checkbox"
                  checked={Boolean(editProfileForm.is_private)}
                  onChange={onEditProfileField}
                />
                <span>Private profile</span>
              </label>
              <button className="primary-button" type="submit" disabled={loading}>
                Save profile
              </button>
            </form>
          </div>
        ) : null}

        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Profile</p>
              <h2>My Posts</h2>
            </div>
          </div>
          <FeedList
            posts={myPosts}
            currentUser={currentUser}
            onDeletePost={onDeletePost}
            loading={loading}
            onOpenPost={onOpenPost}
          />
        </article>
      </section>

      <aside className="right-rail">
        <div className="side-card">
          <h3>Network</h3>
          <div className="stats-grid">
            <span>
              <strong>{myFollowers.length}</strong>
              Followers
            </span>
            <span>
              <strong>{myFollowing.length}</strong>
              Following
            </span>
          </div>
        </div>
      </aside>
    </section>
  );
}

function GroupsPage({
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
  const relevantJoinRequests = selectedGroup
    ? groupJoinRequests.filter((request) => Number(request.group_id) === Number(selectedGroup.id))
    : [];
  const hasGroupSideWork = groupInvitations.length > 0 || groupJoinRequests.length > 0;

  return (
    <section className={hasGroupSideWork ? "social-layout" : "social-layout groups-layout-focused"}>
      <aside className="left-rail">
        <ProfileCard
          user={currentUser}
          followersCount={myFollowers.length}
          followingCount={myFollowing.length}
          onOpenFollowers={() => onOpenFollowers(currentUser.id)}
          onOpenFollowing={() => onOpenFollowing(currentUser.id)}
        />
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
      </aside>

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
        <article className="composer-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Create</p>
              <h2>New Group</h2>
            </div>
          </div>
          <form className="tool-form" onSubmit={onCreateGroup}>
            <input name="title" value={groupForm.title} onChange={onGroupFormChange} placeholder="Group title" />
            <textarea name="description" value={groupForm.description} onChange={onGroupFormChange} rows="3" placeholder="What is this group about?" />
            <button className="primary-button" type="submit" disabled={loading}>Create group</button>
          </form>
        </article>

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
                <article className="group-card" key={group.id}>
                  <div className="card-title-row">
                    <h3>{group.title}</h3>
                    <span className="group-badge">{group.member_count} members</span>
                  </div>
                  <p>{group.description || "No description yet."}</p>
                  <div className="button-row">
                    <button type="button" onClick={() => onOpenGroup(group.id)} disabled={loading}>Open</button>
                    {!group.is_member ? (
                      <button className="ghost-button" type="button" onClick={() => onRequestJoin(group.id)} disabled={loading}>
                        Request to join
                      </button>
                    ) : null}
                  </div>
                </article>
              ))
            )}
          </div>
        </article>

        {selectedGroup ? (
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

function PageHero({ eyebrow, title, subtitle, stats = [] }) {
  return (
    <article className="page-hero">
      <div className="page-hero-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {stats.length ? (
        <div className="page-hero-stats">
          {stats.map((item) => (
            <div className="page-hero-stat" key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function StatusPill({ status }) {
  return (
    <div className="status-pill">
      <span className="status-dot" />
      <span>{status}</span>
    </div>
  );
}

function ChatNotification({ notification, onDismiss }) {
  return (
    <button className="chat-notification" type="button" onClick={onDismiss}>
      <span className="chat-notification-avatar">{notification.sender?.[0]?.toUpperCase() || "M"}</span>
      <span className="chat-notification-body">
        <strong>{notification.sender}</strong>
        <span>{notification.content}</span>
      </span>
    </button>
  );
}

function RegisterPage({ form, loading, onChange, onSubmit, onGoLogin }) {
  return (
    <form className="auth-form" onSubmit={onSubmit}>
      <div>
        <h2>Create your account</h2>
        <p></p>
      </div>

      <div className="form-grid register-grid">
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={onChange} required />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            required
          />
        </label>

        <label>
          First Name
          <input name="first_name" value={form.first_name} onChange={onChange} required />
        </label>

        <label>
          Last Name
          <input name="last_name" value={form.last_name} onChange={onChange} required />
        </label>

        <label>
          Date Of Birth
          <input
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={onChange}
            required
          />
        </label>
      </div>

      <section className="register-profile-section">
        <div>
          <h3>Profile details</h3>
          <p className="inline-note">Optional now, easy to change later.</p>
        </div>
        <div className="form-grid register-grid">
          <label>
            Avatar Image
            <input name="avatar_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onChange} />
          </label>

          <label>
            Avatar URL
            <input name="avatar_url" value={form.avatar_url} onChange={onChange} />
          </label>

          <label>
            Nickname
            <input name="nickname" value={form.nickname} onChange={onChange} />
          </label>

          <label>
            About Me
            <textarea name="about_me" value={form.about_me} onChange={onChange} rows="3" />
          </label>

          <label className="checkbox-row">
            <input name="is_private" type="checkbox" checked={Boolean(form.is_private)} onChange={onChange} />
            <span>Private profile</span>
          </label>
        </div>
      </section>

      <button className="primary-button" type="submit" disabled={loading}>
        Create account
      </button>
      <button className="text-button" type="button" onClick={onGoLogin}>
        Already have an account? Login
      </button>
    </form>
  );
}

function LoginPage({ form, loading, onChange, onSubmit, onGoRegister }) {
  return (
    <form className="auth-form compact" onSubmit={onSubmit}>
      <div>
        <h2>Welcome back</h2>
        <p></p>
      </div>

      <label>
        Email or Nickname
        <input name="login" value={form.login} onChange={onChange} required />
      </label>

      <label>
        Password
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={onChange}
          required
        />
      </label>

      <button className="primary-button" type="submit" disabled={loading}>
        Login
      </button>
      <button className="text-button" type="button" onClick={onGoRegister}>
        Need an account? Register
      </button>
    </form>
  );
}

function HomePage({
  currentUser,
  postForm,
  feed,
  followTargetLogin,
  pendingRequests,
  myFollowers,
  myFollowing,
  loading,
  onPostChange,
  onCreatePost,
  onDeletePost,
  onOpenPost,
  onOpenFollowers,
  onOpenFollowing,
  onFollowTargetChange,
  onFindProfile,
  onRequestDecision,
  onOpenProfile,
}) {
  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard
          user={currentUser}
          followersCount={myFollowers.length}
          followingCount={myFollowing.length}
          onOpenFollowers={() => onOpenFollowers(currentUser.id)}
          onOpenFollowing={() => onOpenFollowing(currentUser.id)}
        />
      </aside>

      <section className="feed-column">
        <PostComposer
          user={currentUser}
          form={postForm}
          loading={loading}
          onChange={onPostChange}
          onSubmit={onCreatePost}
        />
        <div className="feed-header">
          <div>
            <p className="eyebrow">Timeline</p>
            <h2>Feed</h2>
          </div>
        </div>
        <FeedList
          posts={feed}
          currentUser={currentUser}
          onDeletePost={onDeletePost}
          loading={loading}
          onOpenPost={onOpenPost}
        />
      </section>

      <aside className="right-rail">
        <FollowPanel
          followTargetLogin={followTargetLogin}
          pendingRequests={pendingRequests}
          myFollowing={myFollowing}
          loading={loading}
          onFollowTargetChange={onFollowTargetChange}
          onFindProfile={onFindProfile}
          onRequestDecision={onRequestDecision}
          onOpenProfile={onOpenProfile}
        />
      </aside>
    </section>
  );
}

function ProfileCard({ user, followersCount = 0, followingCount = 0, onOpenFollowers, onOpenFollowing }) {
  return (
    <article className="profile-card">
      <div className="cover" />
      <div className="profile-body">
        <div className="profile-main">
          <Avatar user={user} className="profile-avatar" />
          <div>
            <h2>{displayName(user)}</h2>
            <span className="visibility-pill">{user.is_private ? "Private profile" : "Public profile"}</span>
          </div>
        </div>
        <p className="profile-bio">{user.about_me || "No bio yet."}</p>
        <dl className="profile-meta">
          <button type="button" onClick={onOpenFollowers}>
            <dt>Followers</dt>
            <dd>{followersCount}</dd>
          </button>
          <button type="button" onClick={onOpenFollowing}>
            <dt>Following</dt>
            <dd>{followingCount}</dd>
          </button>
        </dl>
      </div>
    </article>
  );
}

function PostComposer({ user, form, loading, onChange, onSubmit }) {
  return (
    <form className="composer-card" onSubmit={onSubmit}>
      <div className="composer-top">
        <Avatar user={user} />
        <textarea
          name="content"
          value={form.content}
          onChange={onChange}
          rows="3"
          placeholder="What's on your mind?"
        />
      </div>
      <div className="composer-tools composer-stack">
        <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onChange} />
        <select name="privacy" value={form.privacy} onChange={onChange}>
          <option value="public">Public</option>
          <option value="followers">Followers only</option>
          <option value="private">Selected followers only</option>
        </select>
        {form.privacy === "private" ? (
          <input
            name="selected_followers"
            value={form.selected_followers}
            onChange={onChange}
            placeholder="Comma-separated follower usernames or emails"
          />
        ) : null}
        <button className="primary-button" type="submit" disabled={loading}>
          Post
        </button>
      </div>
      <p className="inline-note">Images support JPEG, PNG, and GIF.</p>
    </form>
  );
}

function FeedList({
  posts,
  currentUser,
  onDeletePost,
  loading,
  onOpenPost,
}) {
  if (!posts.length) {
    return (
      <article className="empty-feed">
        <h3>No posts yet.</h3>
      </article>
    );
  }

  return (
    <div className="feed-list">
      {posts.map((post) => (
        <article
          className="post-card clickable-post"
          key={post.id}
          role="button"
          tabIndex="0"
          onClick={() => onOpenPost?.(post.id)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onOpenPost?.(post.id);
            }
          }}
        >
          <header className="post-header">
            <Avatar user={postAvatarUser(post, currentUser)} className="small" />
            <div>
              <strong>{postAuthorLabel(post, currentUser)}</strong>
              <p>{formatDate(post.created_at)} - {post.privacy || "Public post"}</p>
            </div>
          </header>
          <p className="post-content">{post.content}</p>
          {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
          <footer className="post-footer post-actions">
            <div className="button-row">
              <span>{post.privacy || "Public post"}</span>
              <span className="muted">View discussion</span>
            </div>
            {post.user_id === currentUser.id ? (
              <button
                className="text-button danger"
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onDeletePost(post.id);
                }}
                disabled={loading}
              >
                Delete
              </button>
            ) : null}
          </footer>
        </article>
      ))}
    </div>
  );
}

function PostComments({ postID, comments, currentUser, draft, loading, onDraftChange, onSubmit }) {
  return (
    <section className="post-comments">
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

      <form className="comment-form-inline" onSubmit={(event) => onSubmit(postID, event)}>
        <textarea
          name="content"
          value={draft.content}
          onChange={(event) => onDraftChange(postID, event)}
          rows="3"
          placeholder="Write a comment"
        />
        <div className="comment-form-actions">
          <input
            name="image_file"
            type="file"
            accept="image/jpeg,image/png,image/gif"
            onChange={(event) => onDraftChange(postID, event)}
          />
          <button className="primary-button" type="submit" disabled={loading}>Add comment</button>
        </div>
        {draft.image_file ? <p className="inline-note">Attached: {draft.image_file.name}</p> : null}
      </form>
    </section>
  );
}

function FollowPanel({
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
            <p className="muted">No requests.</p>
          ) : (
            <div className="request-list">
              {pendingRequests.map((request) => (
                <div className="mini-request" key={request.id}>
                  <p>{request.requester_name || request.nickname || request.email || "Someone"} wants to follow you.</p>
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
          <MiniUserList title="Following" users={myFollowing} onSelectUser={(user) => onOpenProfile(user.id)} actionLabel="View" />
        </section>
      </article>
    </div>
  );
}

function MiniUserList({ title, users, onSelectUser, actionLabel = "Open" }) {
  return (
    <div className="mini-list">
      <h4>{title}</h4>
      {users.length === 0 ? (
        <p className="muted">No users yet.</p>
      ) : (
        users.map((user) => (
          <div className="mini-user" key={`${title}-${user.id}`}>
            <Avatar user={user} className="tiny" />
            <span>{userLabel(user)}</span>
            {onSelectUser ? (
              <button className="text-button" type="button" onClick={() => onSelectUser(user)}>
                {actionLabel}
              </button>
            ) : null}
          </div>
        ))
      )}
    </div>
  );
}

