import { useEffect, useRef, useState } from "react";

import { useWebSocket } from "./hooks/useWebSocket";

const initialRegisterForm = {
  email: "",
  password: "",
  first_name: "",
  last_name: "",
  date_of_birth: "",
  avatar_url: "",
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

function getCurrentPath() {
  return window.location.pathname || "/";
}

function displayName(user) {
  if (!user) {
    return "Guest";
  }
  return user.nickname || `${user.first_name} ${user.last_name}`;
}

function initials(user) {
  if (!user) {
    return "?";
  }
  return `${user.first_name?.[0] || ""}${user.last_name?.[0] || ""}`.toUpperCase() || "?";
}

function userLabel(user) {
  if (!user) {
    return "";
  }
  return user.nickname || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email;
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
  const [openComments, setOpenComments] = useState({});
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentLoading, setCommentLoading] = useState({});
  const [followTargetLogin, setFollowTargetLogin] = useState("");
  const [inspectUserLogin, setInspectUserLogin] = useState("");
  const [pendingRequests, setPendingRequests] = useState([]);
  const [networkFollowers, setNetworkFollowers] = useState([]);
  const [networkFollowing, setNetworkFollowing] = useState([]);
  const [myFollowers, setMyFollowers] = useState([]);
  const [myFollowing, setMyFollowing] = useState([]);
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
  const [chatNotification, setChatNotification] = useState(null);
  const notificationTimerRef = useRef(null);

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
  });

  useEffect(() => {
    return () => {
      clearTimeout(notificationTimerRef.current);
    };
  }, []);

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
      setNetworkFollowers([]);
      setNetworkFollowing([]);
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
      setChatForm(initialChatForm);
      setCommentsByPost({});
      setOpenComments({});
      setCommentDrafts({});
      setCommentLoading({});
    }
  }, [currentUser]);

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
        throw new Error("Request timed out. Make sure the Go backend is running on localhost:8080.");
      }
      throw new Error("Could not reach the backend. Make sure the Go server is running before using the app.");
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
    const knownUsers = [...myFollowers, ...myFollowing, ...networkFollowers, ...networkFollowing];
    const sender = knownUsers.find((user) => Number(user.id) === Number(message.sender_id));
    if (sender) {
      return userLabel(sender);
    }
    if (Number(chatForm.target_user_id) === Number(message.sender_id) && chatForm.target_login) {
      return chatForm.target_login;
    }
    return `User #${message.sender_id}`;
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

  async function handleRegister(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const data = await request("/auth/register", {
        method: "POST",
        body: registerForm,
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
      setStatus(data.message || "Logout successful.");
      navigate("/login", true);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRefreshMe() {
    setLoading(true);

    try {
      const data = await request("/auth/me");
      setCurrentUser(data.user);
      await loadMyProfile();
      await loadMyNetwork(data.user.id);
      setStatus("Session is active.");
    } catch (error) {
      setCurrentUser(null);
      setStatus(error.message);
      navigate("/login", true);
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

  async function toggleComments(postID) {
    const isOpen = Boolean(openComments[postID]);
    if (isOpen) {
      setOpenComments((prev) => ({
        ...prev,
        [postID]: false,
      }));
      return;
    }

    setOpenComments((prev) => ({
      ...prev,
      [postID]: true,
    }));

    if (!commentsByPost[postID]) {
      await loadCommentsForPost(postID, { silent: true });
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
      setOpenComments((prev) => ({
        ...prev,
        [postID]: true,
      }));
      setStatus("Comment created.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendFollow(event) {
    event.preventDefault();
    if (!followTargetLogin.trim()) {
      setStatus("Enter a username or email first.");
      return;
    }

    setLoading(true);
    try {
      const targetUser = await resolveUser(followTargetLogin);
      const data = await request(`/follow/${targetUser.id}`, { method: "POST" });
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      setStatus(data.message || "Follow action completed.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleUnfollow(event) {
    event.preventDefault();
    if (!followTargetLogin.trim()) {
      setStatus("Enter a username or email first.");
      return;
    }

    setLoading(true);
    try {
      const targetUser = await resolveUser(followTargetLogin);
      const data = await request(`/follow/${targetUser.id}`, { method: "DELETE" });
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      setStatus(data.message || "Unfollowed successfully.");
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadRequests() {
    setLoading(true);
    try {
      const data = await request("/follow-requests");
      setPendingRequests(data.requests || []);
      setStatus("Loaded pending follow requests.");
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
      await handleLoadRequestsAfterDecision();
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

  async function handleLoadFollowers(event) {
    event.preventDefault();
    if (!inspectUserLogin.trim()) {
      setStatus("Enter a username or email to inspect first.");
      return;
    }

    setLoading(true);
    try {
      const lookup = await request(`/users/lookup?login=${encodeURIComponent(inspectUserLogin.trim())}`);
      const data = await request(`/users/${lookup.user.id}/followers`);
      setNetworkFollowers(data.followers || []);
      setStatus(`Loaded followers for ${lookup.user.nickname || lookup.user.email}.`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadFollowing(event) {
    event.preventDefault();
    if (!inspectUserLogin.trim()) {
      setStatus("Enter a username or email to inspect first.");
      return;
    }

    setLoading(true);
    try {
      const lookup = await request(`/users/lookup?login=${encodeURIComponent(inspectUserLogin.trim())}`);
      const data = await request(`/users/${lookup.user.id}/following`);
      setNetworkFollowing(data.following || []);
      setStatus(`Loaded following for ${lookup.user.nickname || lookup.user.email}.`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLoadRequestsAfterDecision() {
    const data = await request("/follow-requests");
    setPendingRequests(data.requests || []);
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
      const data = await request(`/messages/private/${targetUser.id}`);
      setChatMessages(data.messages || []);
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
      const data = await request("/profile/me", {
        method: "PATCH",
        body: editProfileForm,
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

  async function handleRefreshMyPosts() {
    if (!currentUser) {
      return;
    }
    setLoading(true);
    try {
      await loadMyPosts(currentUser.id);
      setStatus("Profile posts refreshed.");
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
      const data = await request("/notifications");
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unread_count || 0);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleMarkNotificationRead(notificationID) {
    setLoading(true);
    try {
      const data = await request("/notifications/" + notificationID + "/read", { method: "POST" });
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
      const data = await request("/notifications/read-all", { method: "POST" });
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
    const { name, value, type, checked } = event.target;
    setRegisterForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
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
    setChatForm((prev) => ({
      ...prev,
      target_user_id: name === "target_login" ? "" : prev.target_user_id,
      [name]: value,
    }));
  }

  function updateEditProfileField(event) {
    const { name, value } = event.target;
    setEditProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function openChatWithUser(user) {
    setLoading(true);
    try {
      const data = await request(`/messages/private/${user.id}`);
      setChatMessages(data.messages || []);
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
          <p className="eyebrow">Social Network</p>
          <h1>Syncing your space</h1>
          <p>{status}</p>
        </section>
      </main>
    );
  }

  return (
    <main className={currentUser ? "app-shell" : "auth-shell"}>
      {chatNotification ? (
        <ChatNotification notification={chatNotification} onDismiss={dismissChatNotification} />
      ) : null}

      {currentUser ? (
        <header className="app-header">
          <button className="brand" type="button" onClick={() => navigate("/")}>
            <span className="brand-mark">SN</span>
            <span>Social Network</span>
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
              className={path === "/notifications" ? "top-nav-item active nav-with-count" : "top-nav-item nav-with-count"}
              type="button"
              onClick={() => navigate("/notifications")}
            >
              Notifications
              {unreadNotifications > 0 ? <span className="nav-count">{unreadNotifications}</span> : null}
            </button>
            <button className="top-nav-item" type="button" onClick={handleRefreshMe}>
              Sync
            </button>
          </nav>
          <div className="header-profile">
            <span className="avatar small">{initials(currentUser)}</span>
            <span>{displayName(currentUser)}</span>
            <button className="ghost-button" onClick={handleLogout} disabled={loading} type="button">
              Logout
            </button>
          </div>
        </header>
      ) : null}

      {!currentUser ? (
        <>
          <section className="auth-hero">
            <p className="eyebrow">Student Social Network</p>
            <h1>A sharper home for every part of the project.</h1>
            <p>
              Move between feed, profile, groups, notifications, and chat in one calmer interface
              while the Go backend keeps sessions, privacy, and data in sync.
            </p>
          </section>

          <section className="auth-panel">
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

            <StatusPill status={status} />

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
        </>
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
          onRefreshMyPosts={handleRefreshMyPosts}
          onDeletePost={handleDeletePost}
        />
      ) : path === "/groups" ? (
        <GroupsPage
          currentUser={currentUser}
          status={status}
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
          onRefreshGroups={loadGroups}
          onRefreshMyGroups={loadMyGroups}
          onRequestJoin={handleRequestJoinGroup}
          onInviteUser={handleInviteToGroup}
          onRefreshInvitations={loadGroupInvitations}
          onInvitationDecision={handleGroupInvitationDecision}
          onRefreshJoinRequests={loadGroupJoinRequests}
          onJoinRequestDecision={handleGroupJoinRequestDecision}
          onCreateEvent={handleCreateGroupEvent}
          onCreateGroupPost={handleCreateGroupPost}
          onDeleteGroupPost={handleDeleteGroupPost}
          onToggleGroupPostComments={toggleGroupPostComments}
          onCreateGroupPostComment={handleCreateGroupPostComment}
          onRefreshGroupPosts={() => selectedGroup?.id ? loadGroupPosts(selectedGroup.id) : Promise.resolve()}
          onRespondEvent={handleEventResponse}
          onRefreshGroupChat={() => selectedGroup?.id ? loadGroupMessages(selectedGroup.id) : Promise.resolve()}
          onSendGroupChat={handleSendGroupMessage}
        />
      ) : path === "/notifications" ? (
        <NotificationsPage
          currentUser={currentUser}
          status={status}
          notifications={notifications}
          unreadNotifications={unreadNotifications}
          loading={loading}
          onRefreshNotifications={loadNotifications}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
        />
      ) : (
        <HomePage
          currentUser={currentUser}
          status={status}
          postForm={postForm}
          feed={feed}
          followTargetLogin={followTargetLogin}
          inspectUserLogin={inspectUserLogin}
          pendingRequests={pendingRequests}
          networkFollowers={networkFollowers}
          networkFollowing={networkFollowing}
          myFollowers={myFollowers}
          myFollowing={myFollowing}
          chatForm={chatForm}
          chatMessages={chatMessages}
          commentsByPost={commentsByPost}
          openComments={openComments}
          commentDrafts={commentDrafts}
          commentLoading={commentLoading}
          isChatConnected={isChatConnected}
          loading={loading}
          onPostChange={updatePostField}
          onCommentDraftChange={updateCommentDraft}
          onChatChange={updateChatField}
          onCreatePost={handleCreatePost}
          onCreateInlineComment={handleInlineCommentCreate}
          onDeletePost={handleDeletePost}
          onToggleComments={toggleComments}
          onLoadFeed={loadFeed}
          onLoadChat={handleLoadChat}
          onSendChat={handleSendChat}
          onFollowTargetChange={setFollowTargetLogin}
          onInspectUserChange={setInspectUserLogin}
          onSendFollow={handleSendFollow}
          onUnfollow={handleUnfollow}
          onLoadRequests={handleLoadRequests}
          onRequestDecision={handleRequestDecision}
          onLoadFollowers={handleLoadFollowers}
          onLoadFollowing={handleLoadFollowing}
          onOpenChatWithUser={openChatWithUser}
        />
      )}
    </main>
  );
}

function NotificationsPage({
  currentUser,
  status,
  notifications,
  unreadNotifications,
  loading,
  onRefreshNotifications,
  onMarkRead,
  onMarkAllRead,
}) {
  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard user={currentUser} />
        <article className="side-card">
          <h3>Unread</h3>
          <div className="stats-grid">
            <span>
              <strong>{unreadNotifications}</strong>
              New notifications
            </span>
          </div>
        </article>
      </aside>

      <section className="feed-column">
        <PageHero
          eyebrow="Inbox"
          title="Notifications"
          subtitle="Follow requests, invitations, join approvals, and event activity stay here so nothing gets missed."
          stats={[
            { label: "Unread now", value: unreadNotifications },
            { label: "Total items", value: notifications.length },
          ]}
        />
        <StatusPill status={status} />
        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Activity</p>
              <h2>Notifications</h2>
            </div>
            <div className="button-row">
              <button className="ghost-button" type="button" onClick={onRefreshNotifications} disabled={loading}>
                Refresh
              </button>
              <button type="button" onClick={onMarkAllRead} disabled={loading || notifications.length === 0}>
                Mark all read
              </button>
            </div>
          </div>

          <div className="notification-stack">
            {notifications.length === 0 ? (
              <p className="muted">No notifications yet. Try a private follow request, group invite, join request, or group event.</p>
            ) : (
              notifications.map((notification) => (
                <article
                  className={notification.is_read ? "notification-card" : "notification-card unread"}
                  key={notification.id}
                >
                  <div className="card-title-row">
                    <div>
                      <h3>{notification.title}</h3>
                      <p>{notification.message}</p>
                    </div>
                    {!notification.is_read ? <span className="unread-dot" /> : null}
                  </div>
                  <div className="notification-meta">
                    <span>{notification.actor_name || "System"}</span>
                    <span>{notification.created_at}</span>
                    <span>{notification.type}</span>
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

      <aside className="right-rail">
        <article className="side-card">
          <h3>What appears here</h3>
          <ul className="plain-list">
            <li>Private follow requests</li>
            <li>Group invitations</li>
            <li>Group join requests sent to creators</li>
            <li>New group events for members</li>
          </ul>
        </article>
      </aside>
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
  onRefreshMyPosts,
  onDeletePost,
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard user={currentUser} />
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
          <dl className="profile-meta">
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
                  Avatar URL
                  <input
                    name="avatar_url"
                    value={editProfileForm.avatar_url}
                    onChange={onEditProfileField}
                  />
                </label>
              </div>
              <label>
                About Me
                <textarea
                  name="about_me"
                  value={editProfileForm.about_me}
                  onChange={onEditProfileField}
                  rows="3"
                />
              </label>
              <button type="submit" disabled={loading}>
                Save Profile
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
            <button className="ghost-button" type="button" onClick={onRefreshMyPosts} disabled={loading}>
              Refresh
            </button>
          </div>
          <FeedList
            posts={myPosts}
            currentUser={currentUser}
            onDeletePost={onDeletePost}
            loading={loading}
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
  status,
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
  onRefreshGroups,
  onRefreshMyGroups,
  onRequestJoin,
  onInviteUser,
  onRefreshInvitations,
  onInvitationDecision,
  onRefreshJoinRequests,
  onJoinRequestDecision,
  onCreateEvent,
  onCreateGroupPost,
  onDeleteGroupPost,
  onToggleGroupPostComments,
  onCreateGroupPostComment,
  onRefreshGroupPosts,
  onRespondEvent,
  onRefreshGroupChat,
  onSendGroupChat,
}) {
  const relevantJoinRequests = selectedGroup
    ? groupJoinRequests.filter((request) => Number(request.group_id) === Number(selectedGroup.id))
    : [];

  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard user={currentUser} />
        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Groups</p>
              <h2>My Groups</h2>
            </div>
            <button className="ghost-button" type="button" onClick={onRefreshMyGroups} disabled={loading}>
              Refresh
            </button>
          </div>
          <div className="mini-list">
            {myGroups.length === 0 ? (
              <p className="muted">You are not in any groups yet.</p>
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
        <StatusPill status={status} />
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
            <button type="submit" disabled={loading}>Create group</button>
          </form>
        </article>

        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Browse</p>
              <h2>Discover groups</h2>
            </div>
            <button className="ghost-button" type="button" onClick={onRefreshGroups} disabled={loading}>
              Refresh
            </button>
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
                        Request Join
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
                  <p className="muted">No members loaded.</p>
                ) : (
                  selectedGroupMembers.map((member) => (
                    <div className="mini-user" key={String(member.group_id) + "-" + String(member.user_id)}>
                      <span className="avatar tiny">{String(member.first_name?.[0] || "U").toUpperCase()}</span>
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
                  <button type="submit" disabled={loading}>Send invite</button>
                </form>
              </section>
            ) : null}

            {selectedGroup.is_member ? (
              <section className="group-section">
                <div className="feed-header">
                  <h3>Group posts</h3>
                  <button className="ghost-button" type="button" onClick={onRefreshGroupPosts} disabled={loading}>Refresh</button>
                </div>
                <form className="tool-form" onSubmit={onCreateGroupPost}>
                  <textarea name="content" value={groupPostForm.content} onChange={onGroupPostChange} rows="3" placeholder="Share something with the group" />
                  <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={onGroupPostChange} />
                  <button type="submit" disabled={loading}>Create group post</button>
                </form>
                <div className="feed-list">
                  {selectedGroupPosts.length === 0 ? (
                    <p className="muted">No group posts yet.</p>
                  ) : (
                    selectedGroupPosts.map((post) => (
                      <article className="post-card" key={post.id}>
                        <header className="post-header">
                          <span className="avatar small">{String((post.author_name || "U")[0] || "U").toUpperCase()}</span>
                          <div>
                            <strong>{post.author_name || ("User #" + post.user_id)}</strong>
                            <p>{post.created_at}</p>
                          </div>
                        </header>
                        <p className="post-content">{post.content}</p>
                        {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
                        <footer className="post-footer post-actions">
                          <div className="button-row">
                            <span>Group Post #{post.id}</span>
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
                                <p className="muted">No comments yet. Be the first to reply.</p>
                              ) : (
                                (groupPostCommentsByPost[post.id] || []).map((comment) => (
                                  <div className="comment-card" key={comment.id}>
                                    <strong>{comment.author_name || ("User #" + comment.user_id)}</strong>
                                    <p>{comment.content || "Image comment"}</p>
                                    {comment.image_url ? <img className="post-image" src={comment.image_url} alt="" /> : null}
                                    <span>{comment.created_at}</span>
                                  </div>
                                ))
                              )}
                            </div>
                            <form className="comment-form-inline" onSubmit={(event) => onCreateGroupPostComment(post.id, event)}>
                              <textarea name="content" value={(groupPostCommentDrafts[post.id] || { content: "", image_file: null }).content} onChange={(event) => onGroupPostCommentDraftChange(post.id, event)} rows="3" placeholder="Write a comment" />
                              <div className="comment-form-actions">
                                <input name="image_file" type="file" accept="image/jpeg,image/png,image/gif" onChange={(event) => onGroupPostCommentDraftChange(post.id, event)} />
                                <button type="submit" disabled={loading}>Add comment</button>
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
                  <button type="submit" disabled={loading}>Create event</button>
                </form>
                <div className="event-list">
                  {selectedGroupEvents.length === 0 ? (
                    <p className="muted">No events yet.</p>
                  ) : (
                    selectedGroupEvents.map((event) => (
                      <article className="event-card" key={event.id}>
                        <div className="card-title-row">
                          <strong>{event.title}</strong>
                          <span className="muted">{new Date(event.event_time).toLocaleString()}</span>
                        </div>
                        <p>{event.description || "No description."}</p>
                        <div className="button-row">
                          <button type="button" onClick={() => onRespondEvent(event.id, "going")} disabled={loading}>Going</button>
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
                  <button className="ghost-button" type="button" onClick={onRefreshGroupChat} disabled={loading}>Refresh</button>
                </div>
                <div className="chat-thread group-chat-thread">
                  {groupMessages.length === 0 ? (
                    <p className="muted">No group messages yet.</p>
                  ) : (
                    groupMessages.map((message) => (
                      <div className="chat-message" key={message.id}>
                        <strong>{message.sender_name || ("User #" + message.sender_id)}</strong>
                        <p>{message.content}</p>
                        <span>{message.created_at}</span>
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
                  <button type="submit" disabled={loading}>Send group message</button>
                </form>
              </section>
            ) : null}

            {selectedGroup.is_creator ? (
              <section className="group-section">
                <h3>Join Requests</h3>
                {relevantJoinRequests.length === 0 ? (
                  <p className="muted">No pending join requests for this group.</p>
                ) : (
                  <div className="request-list">
                    {relevantJoinRequests.map((request) => (
                      <div className="mini-request" key={request.id}>
                        <p>{request.requester_name} wants to join.</p>
                        <div className="button-row">
                          <button type="button" onClick={() => onJoinRequestDecision(request.id, "accept")} disabled={loading}>Accept</button>
                          <button className="ghost-button" type="button" onClick={() => onJoinRequestDecision(request.id, "reject")} disabled={loading}>Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            ) : null}
          </article>
        ) : null}
      </section>

      <aside className="right-rail">
        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Invitations</p>
              <h2>My Group Invites</h2>
            </div>
            <button className="ghost-button" type="button" onClick={onRefreshInvitations} disabled={loading}>Refresh</button>
          </div>
          {groupInvitations.length === 0 ? (
            <p className="muted">No pending invitations.</p>
          ) : (
            <div className="request-list">
              {groupInvitations.map((invitation) => (
                <div className="mini-request" key={invitation.id}>
                  <p>{invitation.inviter_name} invited you to {invitation.group_title}.</p>
                  <div className="button-row">
                    <button type="button" onClick={() => onInvitationDecision(invitation.id, "accept")} disabled={loading}>Accept</button>
                    <button className="ghost-button" type="button" onClick={() => onInvitationDecision(invitation.id, "reject")} disabled={loading}>Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="side-card">
          <div className="feed-header">
            <div>
              <p className="eyebrow">Owner Tools</p>
              <h2>All Join Requests</h2>
            </div>
            <button className="ghost-button" type="button" onClick={onRefreshJoinRequests} disabled={loading}>Refresh</button>
          </div>
          {groupJoinRequests.length === 0 ? (
            <p className="muted">No pending requests across your groups.</p>
          ) : (
            <div className="request-list">
              {groupJoinRequests.map((request) => (
                <div className="mini-request" key={request.id}>
                  <p>{request.requester_name} wants to join {request.group_title}.</p>
                  <div className="button-row">
                    <button type="button" onClick={() => onJoinRequestDecision(request.id, "accept")} disabled={loading}>Accept</button>
                    <button className="ghost-button" type="button" onClick={() => onJoinRequestDecision(request.id, "reject")} disabled={loading}>Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </aside>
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
        <h2>Create account</h2>
        <p>Use the same fields required by the project subject.</p>
      </div>

      <div className="form-grid">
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

        <label>
          Nickname
          <input name="nickname" value={form.nickname} onChange={onChange} />
        </label>
      </div>

      <label>
        Avatar URL
        <input name="avatar_url" value={form.avatar_url} onChange={onChange} />
      </label>

      <label>
        About Me
        <textarea name="about_me" value={form.about_me} onChange={onChange} rows="3" />
      </label>

      <label className="switch-row">
        <input
          name="is_private"
          type="checkbox"
          checked={form.is_private}
          onChange={onChange}
        />
        <span>Private profile</span>
      </label>

      <button type="submit" disabled={loading}>
        Create Account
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
        <p>Log in with email or nickname. The backend creates your session cookie.</p>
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

      <button type="submit" disabled={loading}>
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
  status,
  postForm,
  feed,
  followTargetLogin,
  inspectUserLogin,
  pendingRequests,
  networkFollowers,
  networkFollowing,
  myFollowers,
  myFollowing,
  chatForm,
  chatMessages,
  commentsByPost,
  openComments,
  commentDrafts,
  commentLoading,
  isChatConnected,
  loading,
  onPostChange,
  onCommentDraftChange,
  onChatChange,
  onCreatePost,
  onCreateInlineComment,
  onDeletePost,
  onToggleComments,
  onLoadFeed,
  onLoadChat,
  onSendChat,
  onFollowTargetChange,
  onInspectUserChange,
  onSendFollow,
  onUnfollow,
  onLoadRequests,
  onRequestDecision,
  onLoadFollowers,
  onLoadFollowing,
  onOpenChatWithUser,
}) {
  return (
    <section className="social-layout">
      <aside className="left-rail">
        <ProfileCard user={currentUser} />
        <div className="side-card">
          <h3>At a glance</h3>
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

      <section className="feed-column">
        <PageHero
          eyebrow="Home"
          title={`Good to see you, ${currentUser.first_name}.`}
          subtitle="Your feed, follow activity, private messages, groups, and comments now live in one shared dashboard."
          stats={[
            { label: "Followers", value: myFollowers.length },
            { label: "Following", value: myFollowing.length },
            { label: "Feed posts", value: feed.length },
          ]}
        />
        <StatusPill status={status} />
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
            <h2>Community feed</h2>
          </div>
          <button className="ghost-button" onClick={onLoadFeed} disabled={loading} type="button">
            Refresh Feed
          </button>
        </div>
        <FeedList
          posts={feed}
          currentUser={currentUser}
          onDeletePost={onDeletePost}
          loading={loading}
          commentsByPost={commentsByPost}
          openComments={openComments}
          commentDrafts={commentDrafts}
          commentLoading={commentLoading}
          onToggleComments={onToggleComments}
          onCommentDraftChange={onCommentDraftChange}
          onCreateInlineComment={onCreateInlineComment}
        />
      </section>

      <aside className="right-rail">
        <FollowPanel
          followTargetLogin={followTargetLogin}
          inspectUserLogin={inspectUserLogin}
          pendingRequests={pendingRequests}
          networkFollowers={networkFollowers}
          networkFollowing={networkFollowing}
          myFollowing={myFollowing}
          chatForm={chatForm}
          chatMessages={chatMessages}
          isChatConnected={isChatConnected}
          loading={loading}
          onChatChange={onChatChange}
          onLoadChat={onLoadChat}
          onSendChat={onSendChat}
          onFollowTargetChange={onFollowTargetChange}
          onInspectUserChange={onInspectUserChange}
          onSendFollow={onSendFollow}
          onUnfollow={onUnfollow}
          onLoadRequests={onLoadRequests}
          onRequestDecision={onRequestDecision}
          onLoadFollowers={onLoadFollowers}
          onLoadFollowing={onLoadFollowing}
          onOpenChatWithUser={onOpenChatWithUser}
        />
      </aside>
    </section>
  );
}


function ProfileCard({ user }) {
  return (
    <article className="profile-card">
      <div className="cover" />
      <div className="profile-body">
        <span className="avatar profile-avatar">{initials(user)}</span>
        <h2>{displayName(user)}</h2>
        <p>{user.about_me || "No bio yet."}</p>
        <dl className="profile-meta">
          <div>
            <dt>User ID</dt>
            <dd>{user.id}</dd>
          </div>
          <div>
            <dt>Profile</dt>
            <dd>{user.is_private ? "Private" : "Public"}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

function PostComposer({ user, form, loading, onChange, onSubmit }) {
  return (
    <form className="composer-card" onSubmit={onSubmit}>
      <div className="composer-top">
        <span className="avatar">{initials(user)}</span>
        <textarea
          name="content"
          value={form.content}
          onChange={onChange}
          rows="3"
          placeholder={`What is happening, ${user.first_name}?`}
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
        <button type="submit" disabled={loading}>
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
  commentsByPost = {},
  openComments = {},
  commentDrafts = {},
  commentLoading = {},
  onToggleComments,
  onCommentDraftChange,
  onCreateInlineComment,
}) {
  if (!posts.length) {
    return (
      <article className="empty-feed">
        <h3>No posts yet</h3>
        <p>Create a post or follow someone with public/followers posts to test the feed.</p>
      </article>
    );
  }

  const supportsComments = Boolean(onToggleComments && onCommentDraftChange && onCreateInlineComment);

  return (
    <div className="feed-list">
      {posts.map((post) => (
        <article className="post-card" key={post.id}>
          <header className="post-header">
            <span className="avatar small">U{post.user_id}</span>
            <div>
              <strong>User #{post.user_id}</strong>
              <p>{post.created_at} - {post.privacy}</p>
            </div>
          </header>
          <p className="post-content">{post.content}</p>
          {post.image_url ? <img className="post-image" src={post.image_url} alt="" /> : null}
          <footer className="post-footer post-actions">
            <div className="button-row">
              <span>Post #{post.id}</span>
              {supportsComments ? (
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => onToggleComments(post.id)}
                  disabled={Boolean(commentLoading[post.id])}
                >
                  {openComments[post.id] ? "Hide comments" : "Comments"}
                </button>
              ) : null}
              {commentLoading[post.id] ? <span className="muted">Loading...</span> : null}
            </div>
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
          {supportsComments && openComments[post.id] ? (
            <PostComments
              postID={post.id}
              comments={commentsByPost[post.id] || []}
              draft={commentDrafts[post.id] || { content: "", image_file: null }}
              loading={loading}
              onDraftChange={onCommentDraftChange}
              onSubmit={onCreateInlineComment}
            />
          ) : null}
        </article>
      ))}
    </div>
  );
}

function PostComments({ postID, comments, draft, loading, onDraftChange, onSubmit }) {
  return (
    <section className="post-comments">
      <div className="comment-list">
        {comments.length === 0 ? (
          <p className="muted">No comments yet. Be the first to reply.</p>
        ) : (
          comments.map((comment) => (
            <div className="comment-card" key={comment.id}>
              <strong>User #{comment.user_id}</strong>
              <p>{comment.content || "Image comment"}</p>
              {comment.image_url ? <img className="post-image" src={comment.image_url} alt="" /> : null}
              <span>{comment.created_at}</span>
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
          <button type="submit" disabled={loading}>Add comment</button>
        </div>
        {draft.image_file ? <p className="inline-note">Attached: {draft.image_file.name}</p> : null}
      </form>
    </section>
  );
}

function FollowPanel({
  followTargetLogin,
  inspectUserLogin,
  pendingRequests,
  networkFollowers,
  networkFollowing,
  myFollowing,
  chatForm,
  chatMessages,
  isChatConnected,
  loading,
  onChatChange,
  onLoadChat,
  onSendChat,
  onFollowTargetChange,
  onInspectUserChange,
  onSendFollow,
  onUnfollow,
  onLoadRequests,
  onRequestDecision,
  onLoadFollowers,
  onLoadFollowing,
  onOpenChatWithUser,
}) {
  return (
    <div className="tools-stack">
      <article className="side-card">
        <h3>Follow by username</h3>
        <form className="tool-form" onSubmit={onSendFollow}>
          <input
            value={followTargetLogin}
            onChange={(event) => onFollowTargetChange(event.target.value)}
            placeholder="Username or email"
          />
          <div className="button-row">
            <button type="submit" disabled={loading}>Follow</button>
            <button className="ghost-button" type="button" onClick={onUnfollow} disabled={loading}>
              Unfollow
            </button>
          </div>
        </form>
      </article>

      <article className="side-card">
        <div className="card-title-row">
          <h3>Requests</h3>
          <button className="text-button" type="button" onClick={onLoadRequests} disabled={loading}>
            Load
          </button>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="muted">No pending requests loaded.</p>
        ) : (
          <div className="request-list">
            {pendingRequests.map((request) => (
              <div className="mini-request" key={request.id}>
                <p>User #{request.requester_id} wants to follow you.</p>
                <div className="button-row">
                  <button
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
      </article>

      <article className="side-card">
        <h3>Search connections</h3>
        <form className="tool-form" onSubmit={onLoadFollowers}>
          <input
            value={inspectUserLogin}
            onChange={(event) => onInspectUserChange(event.target.value)}
            placeholder="Username or email"
          />
          <div className="button-row">
            <button type="submit" disabled={loading}>Followers</button>
            <button className="ghost-button" type="button" onClick={onLoadFollowing} disabled={loading}>
              Following
            </button>
          </div>
        </form>
        <MiniUserList title="Followers" users={networkFollowers} />
        <MiniUserList title="Following" users={networkFollowing} />
      </article>

      <article className="side-card">
        <div className="card-title-row">
          <h3>Your following</h3>
        </div>
        <MiniUserList title="Following" users={myFollowing} onSelectUser={onOpenChatWithUser} actionLabel="Chat" />
      </article>

      <article className="side-card">
        <div className="card-title-row">
          <h3>Inbox</h3>
          <span className={isChatConnected ? "chat-badge online" : "chat-badge offline"}>
            {isChatConnected ? "Live" : "Offline"}
          </span>
        </div>
        <form className="tool-form" onSubmit={onLoadChat}>
          <input
            name="target_login"
            value={chatForm.target_login}
            onChange={onChatChange}
            placeholder="Username or email"
          />
          <div className="button-row">
            <button type="submit" disabled={loading}>Open chat</button>
          </div>
        </form>

        <div className="chat-thread">
          {chatMessages.length === 0 ? (
            <p className="muted">No chat loaded yet. You can only message users you follow.</p>
          ) : (
            chatMessages.map((message) => (
              <div className="chat-message" key={message.id}>
                <strong>{message.sender_id === Number(chatForm.target_user_id) ? "Them" : "You"}</strong>
                <p>{message.content}</p>
                <span>{message.created_at}</span>
              </div>
            ))
          )}
        </div>

        <form className="tool-form" onSubmit={onSendChat}>
          <textarea
            name="content"
            value={chatForm.content}
            onChange={onChatChange}
            rows="3"
            placeholder="Send a private message"
          />
          <div className="button-row">
            <button type="submit" disabled={loading}>Send</button>
          </div>
        </form>
      </article>
    </div>
  );
}

function MiniUserList({ title, users, onSelectUser, actionLabel = "Open" }) {
  return (
    <div className="mini-list">
      <h4>{title}</h4>
      {users.length === 0 ? (
        <p className="muted">Nothing loaded.</p>
      ) : (
        users.map((user) => (
          <div className="mini-user" key={`${title}-${user.id}`}>
            <span className="avatar tiny">{String(user.first_name?.[0] || "U").toUpperCase()}</span>
            <span>#{user.id} {user.nickname || user.email}</span>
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







