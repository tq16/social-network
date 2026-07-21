// Route container. Owns all non-auth application state, the websocket
// subscription, every data-loading/action handler (now delegating to the
// services/ layer), and the path-based routing that selects which page to
// render. Auth state comes from AuthContext via useAuth().
//
// NOTE: this project does not use react-router (not installed). The original
// lightweight history-based router is preserved here unchanged so navigation,
// deep links and redirects behave exactly as before.
import { useEffect, useRef, useState } from "react";

import { useAuth } from "../hooks/useAuth.jsx";
import { useWebSocket } from "../hooks/useWebSocket.jsx";
import {
  CHAT_PAGE_SIZE,
  getCurrentPath,
  initialChatForm,
  initialGroupChatForm,
  initialGroupEventForm,
  initialGroupForm,
  initialGroupPostForm,
  initialLoginForm,
  initialPostForm,
  initialRegisterForm,
  normalizeAboutMe,
  shouldShowStatus,
  userLabel,
} from "../utils/helpers.jsx";

import * as postService from "../services/postService.jsx";
import * as profileService from "../services/profileService.jsx";
import * as groupService from "../services/groupService.jsx";
import * as chatService from "../services/chatService.jsx";
import * as notificationService from "../services/notificationService.jsx";

import { AppLayout } from "../components/layout/AppLayout";
import { ProtectedRoute } from "../components/layout/ProtectedRoute";
import { StatusPill } from "../components/common/StatusPill";
import { ChatNotification } from "../components/common/ChatNotification";
import { PostDrawer } from "../components/posts/PostDrawer";
import { CreatePostChoiceModal } from "../components/posts/CreatePostChoiceModal";
import { CreateGroupModal } from "../components/groups/CreateGroupModal";
import { CreateEventModal } from "../components/groups/CreateEventModal";
import { CreateGroupPostModal } from "../components/groups/CreateGroupPostModal";

import { LoginPage } from "../pages/LoginPage";
import { RegisterPage } from "../pages/RegisterPage";
import { HomePage } from "../pages/HomePage";
import { ProfilePage } from "../pages/ProfilePage";
import { ProfileListPage } from "../pages/ProfileListPage";
import { PublicProfilePage } from "../pages/PublicProfilePage";
import { PostDetailPage } from "../pages/PostDetailPage";
import { GroupsPage } from "../pages/GroupsPage";
import { GroupSpacePage } from "../pages/GroupSpacePage";
import { ChatPage } from "../pages/ChatPage";
import { NotificationsPage } from "../pages/NotificationsPage";
import { NotFoundPage } from "../pages/NotFoundPage";

export function AppRoutes() {
  const {
    currentUser,
    setCurrentUser,
    myProfile,
    sessionReady,
    loadMyProfile,
    login,
    register,
    logout,
  } = useAuth();

  const [path, setPath] = useState(getCurrentPath);
  const [editProfileForm, setEditProfileForm] = useState({
    first_name: "",
    last_name: "",
    nickname: "",
    about_me: "",
    avatar_file: null,
    is_private: false,
  });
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
  const [allUsers, setAllUsers] = useState([]);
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
  const [privateConversations, setPrivateConversations] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatHasMore, setChatHasMore] = useState(false);
  const [chatOffset, setChatOffset] = useState(0);
  const [chatHistoryLoading, setChatHistoryLoading] = useState(false);
  const [chatNotification, setChatNotification] = useState(null);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [isCreatePostChoiceOpen, setIsCreatePostChoiceOpen] = useState(false);
  const [isCreateGroupPostOpen, setIsCreateGroupPostOpen] = useState(false);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isCreateEventOpen, setIsCreateEventOpen] = useState(false);
  const [openPostID, setOpenPostID] = useState("");
  const [postDetailPost, setPostDetailPost] = useState(null);
  const statusTimerRef = useRef(null);
  const notificationTimerRef = useRef(null);
  const visibleStatus = shouldShowStatus(status) ? status : "";
  const postDetailID = path.match(/^\/post\/(\d+)$/)?.[1] || "";
  const groupSpaceID = path.match(/^\/groups\/(\d+)$/)?.[1] || "";
  const profileDetailID = path.match(/^\/people\/(\d+)$/)?.[1] || "";
  const profileListMatch = path.match(/^\/people\/(\d+)\/(followers|following)$/);
  const profileListUserID = profileListMatch?.[1] || "";
  const profileListType = profileListMatch?.[2] || "";
  const cachedPostDetail = postDetailID
    ? [...feed, ...myPosts].find((post) => Number(post.id) === Number(postDetailID))
    : null;
  const postDetail = postDetailID ? cachedPostDetail || postDetailPost : null;
  const drawerPost = openPostID
    ? [...feed, ...myPosts].find((post) => Number(post.id) === Number(openPostID))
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

      upsertPrivateConversationFromMessage(incoming);
      void loadPrivateConversations();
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
        if (!incoming.is_read) {
          setUnreadNotifications((count) => count + 1);
        }
        return [incoming, ...prev];
      });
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
      void loadUsers();
      void loadFeed();
      void loadMyPosts(currentUser.id);
      if (profileDetailID) {
        void loadViewedProfile(profileDetailID);
      }
      if (profileListUserID && profileListType) {
        void loadProfileList(profileListUserID, profileListType);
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
      void loadUsers();
      void loadMyPosts(currentUser.id);
      void loadPendingFollowRequests();
      void loadGroups();
      void loadMyGroups();
      void loadGroupInvitations();
      void loadGroupJoinRequests();
      void loadNotifications();
      void loadPrivateConversations();
    } else {
      clearTimeout(notificationTimerRef.current);
      setChatNotification(null);
      setFeed([]);
      setMyPosts([]);
      setMyFollowers([]);
      setMyFollowing([]);
      setAllUsers([]);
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
      setPrivateConversations([]);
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
      setPostDetailPost(null);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !sessionReady || !postDetailID) {
      setPostDetailPost(null);
      return;
    }

    if (cachedPostDetail) {
      setPostDetailPost(cachedPostDetail);
      return;
    }

    void loadPostDetail(postDetailID);
    // Route-derived post loading should only rerun when the URL id, cached match, or auth readiness changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, sessionReady, postDetailID, cachedPostDetail?.id]);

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
    if (!currentUser || !sessionReady || !profileListUserID || !profileListType) {
      return;
    }

    void loadProfileList(profileListUserID, profileListType);
  }, [currentUser, sessionReady, profileListUserID, profileListType]);

  useEffect(() => {
    if (!currentUser || !sessionReady || !groupSpaceID) {
      return;
    }

    void openGroupSpace(groupSpaceID);
    // Route-derived group loading should only rerun when the URL id or auth readiness changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, sessionReady, groupSpaceID]);

  useEffect(() => {
    if (!myProfile) {
      return;
    }

    setEditProfileForm({
      first_name: myProfile.first_name || "",
      last_name: myProfile.last_name || "",
      nickname: myProfile.nickname || "",
      about_me: normalizeAboutMe(myProfile.about_me),
      avatar_file: null,
      is_private: Boolean(myProfile.is_private),
    });
  }, [myProfile]);

  async function resolveUser(login) {
    const value = login.trim();
    if (!value) {
      throw new Error("Enter a username or email first.");
    }

    const data = await profileService.lookupUser(value);
    return data.user;
  }

  async function loadViewedProfile(userID) {
    try {
      const data = await profileService.getProfile(userID);
      setViewedProfile(data.profile || null);
    } catch (error) {
      setViewedProfile(null);
      setStatus(error.message);
    }
  }

  async function loadProfileList(userID, type) {
    setProfileListLoading(true);
    try {
      const data = await profileService.getUserList(userID, type);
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
      profileService.getFollowers(userID),
      profileService.getFollowing(userID),
    ]);
    setMyFollowers(followersData.followers || []);
    setMyFollowing(followingData.following || []);
  }

  async function loadUsers() {
    try {
      const data = await profileService.getUsers();
      setAllUsers(data.users || []);
    } catch (error) {
      setAllUsers([]);
      setStatus(error.message);
    }
  }

  async function handleToggleSelectedFollower(user) {
    setLoading(true);
    try {
      const data = user.isSelectedFollower
        ? await profileService.removeSelectedFollower(user.id)
        : await profileService.addSelectedFollower(user.id);
      setStatus(data.message || (user.isSelectedFollower ? "Removed from Close Friends" : "Added to Close Friends"));
      if (profileListUserID && profileListType) {
        await loadProfileList(profileListUserID, profileListType);
      }
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  function navigate(nextPath, replace = false) {
    const action = replace ? "replaceState" : "pushState";
    window.history[action]({}, "", nextPath);
    setPath(nextPath);
  }

  function openPostDrawer(postID) {
    setOpenPostID(String(postID));
  }

  function closePostDrawer() {
    setOpenPostID("");
  }

  function closeGroup() {
    setSelectedGroup(null);
    setSelectedGroupMembers([]);
    setSelectedGroupEvents([]);
    setSelectedGroupPosts([]);
    setGroupMessages([]);
    setGroupPostCommentsByPost({});
    setGroupPostOpenComments({});
    setGroupPostCommentDrafts({});
    setGroupPostCommentLoading({});
  }

  function openCreatePostFromAction() {
    setIsCreatePostChoiceOpen(true);
  }

  function openGeneralPostComposer() {
    setIsCreatePostChoiceOpen(false);
    setIsCreatePostOpen(true);
    navigate("/");
  }

  function openGroupPostComposer() {
    setIsCreatePostChoiceOpen(false);
    setIsCreateGroupPostOpen(true);
  }

  function openCreateGroupFromAction() {
    setIsCreateGroupOpen(true);
  }

  function openCreateEventFromAction() {
    setIsCreateEventOpen(true);
  }

  function senderNameForNotification(message) {
    const knownUsers = [...myFollowers, ...myFollowing, ...privateConversations];
    const sender = knownUsers.find((user) => Number(user.id) === Number(message.sender_id));
    if (sender) {
      return userLabel(sender);
    }
    if (Number(chatForm.target_user_id) === Number(message.sender_id) && chatForm.target_login) {
      return chatForm.target_login;
    }
    return message.sender_id ? `User ${message.sender_id}` : "Unknown user";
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

      const data = await register(formData);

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
      const data = await login(loginForm);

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
      const data = await logout();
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
      const data = await postService.getFeed();
      setFeed(Array.isArray(data) ? data : []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadMyPosts(userID) {
    try {
      const data = await postService.getUserPosts(userID);
      setMyPosts(Array.isArray(data) ? data : []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadPostDetail(postID) {
    try {
      const data = await postService.getPost(postID);
      setPostDetailPost(data.post || null);
    } catch (error) {
      setPostDetailPost(null);
      setStatus(error.message);
    }
  }

  async function handleCreatePost(event) {
    event.preventDefault();
    if (!postForm.content.trim() && !postForm.image_file) {
      setStatus("Post content or image is required.");
      return false;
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

      await postService.createPost(formData);
      setPostForm(initialPostForm);
      setStatus("Post created.");
      await loadFeed();
      if (currentUser) {
        await loadMyPosts(currentUser.id);
      }
      return true;
    } catch (error) {
      setStatus(error.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleDeletePost(postID) {
    setLoading(true);
    try {
      await postService.deletePost(postID);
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
      const data = await postService.getComments(postID);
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
      const data = await postService.createComment(postID, formData);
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

  async function handleFollowProfile(userID, options = {}) {
    const { refreshProfile = true } = options;
    setLoading(true);
    try {
      const data = await profileService.follow(userID);
      setStatus(data.message || "Follow request sent.");
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      await loadUsers();
      if (refreshProfile) {
        await loadViewedProfile(userID);
      }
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
      const data = await profileService.unfollow(userID);
      setStatus(data.message || "Unfollowed successfully.");
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      await loadUsers();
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
      const data = await profileService.decideFollowRequest(requestID, action);
      setStatus(data.message || `Request ${action}ed.`);
      await loadPendingFollowRequests();
      if (currentUser) {
        await loadMyNetwork(currentUser.id);
      }
      await loadUsers();
      await loadFeed();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadPendingFollowRequests() {
    try {
      const data = await profileService.getFollowRequests();
      setPendingRequests(data.requests || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadPrivateChatPage(targetUserID, options = {}) {
    const { offset = 0, mode = "replace" } = options;
    const data = await chatService.getPrivateMessages(targetUserID, {
      limit: CHAT_PAGE_SIZE,
      offset,
    });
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

  async function loadPrivateConversations() {
    try {
      const data = await chatService.getPrivateConversations();
      setPrivateConversations(data.conversations || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  function upsertPrivateConversationFromMessage(message, user = null) {
    if (!currentUser || !message) {
      return;
    }

    const currentUserID = Number(currentUser.id);
    const senderID = Number(message.sender_id);
    const receiverID = Number(message.receiver_id);
    const otherUserID = senderID === currentUserID ? receiverID : senderID;
    if (!otherUserID || otherUserID === currentUserID) {
      return;
    }

    const knownUser =
      user ||
      privateConversations.find((item) => Number(item.id) === otherUserID) ||
      myFollowing.find((item) => Number(item.id) === otherUserID) ||
      myFollowers.find((item) => Number(item.id) === otherUserID) ||
      null;

    const fallbackLabel = knownUser ? userLabel(knownUser) : `User ${otherUserID}`;
    const nextConversation = {
      id: otherUserID,
      email: knownUser?.email || "",
      first_name: knownUser?.first_name || "",
      last_name: knownUser?.last_name || "",
      nickname: knownUser?.nickname || fallbackLabel,
      avatar_url: knownUser?.avatar_url || "",
      is_private: Boolean(knownUser?.is_private),
      latest_message: message.content || "",
      latest_message_at: message.created_at || "",
    };

    setPrivateConversations((prev) => {
      const withoutExisting = prev.filter((item) => Number(item.id) !== otherUserID);
      return [nextConversation, ...withoutExisting];
    });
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
      let targetUser = null;
      if (!targetUserID) {
        targetUser = await resolveUser(chatForm.target_login);
        targetUserID = String(targetUser.id);
        targetLabel = targetUser.nickname || targetUser.email;
      }

      const data = await chatService.sendPrivateMessage(targetUserID, { content: chatForm.content });
      if (data.message) {
        setChatOffset((offset) => offset + 1);
        setChatMessages((prev) => [...prev, data.message]);
        upsertPrivateConversationFromMessage(data.message, targetUser);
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
      const submittedAboutMe = editProfileForm.about_me.trim();
      formData.append("about_me", submittedAboutMe);
      formData.append("is_private", String(Boolean(editProfileForm.is_private)));
      if (editProfileForm.avatar_file) {
        formData.append("avatar_file", editProfileForm.avatar_file);
      }

      const data = await profileService.updateMyProfile(formData);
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
            about_me: normalizeAboutMe(data.profile.about_me ?? submittedAboutMe),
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
      const data = await groupService.getGroups();
      setGroups(data.groups || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadMyGroups() {
    try {
      const data = await groupService.getMyGroups();
      setMyGroups(data.groups || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupInvitations() {
    try {
      const data = await groupService.getGroupInvitations();
      setGroupInvitations(data.invitations || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupJoinRequests() {
    try {
      const data = await groupService.getGroupJoinRequests();
      setGroupJoinRequests(data.requests || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupMessages(groupID) {
    try {
      const data = await groupService.getGroupMessages(groupID);
      setGroupMessages(data.messages || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupPosts(groupID) {
    try {
      const data = await groupService.getGroupPosts(groupID);
      setSelectedGroupPosts(data.posts || []);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function loadGroupPostComments(postID, options = {}) {
    const { silent = false } = options;
    setGroupPostCommentLoading((prev) => ({ ...prev, [postID]: true }));
    try {
      const data = await groupService.getGroupPostComments(postID);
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
      const data = await notificationService.getNotifications();
      setNotifications(data.notifications || []);
      setUnreadNotifications(data.unread_count || 0);
    } catch (error) {
      setStatus(error.message);
    }
  }

  async function handleMarkNotificationRead(notificationID) {
    setLoading(true);
    try {
      const data = await notificationService.markNotificationRead(notificationID);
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
      const data = await notificationService.markAllNotificationsRead();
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
      const groupData = await groupService.getGroup(groupID);
      setSelectedGroup(groupData.group || null);

      const membersData = await groupService.getGroupMembers(groupID);
      setSelectedGroupMembers(membersData.members || []);

      if (groupData.group?.is_member) {
        const eventsData = await groupService.getGroupEvents(groupID);
        setSelectedGroupEvents(eventsData.events || []);
        await Promise.all([loadGroupMessages(groupID), loadGroupPosts(groupID)]);
      } else {
        setSelectedGroupEvents([]);
        setSelectedGroupPosts([]);
        setGroupMessages([]);
      }

      setStatus("Opened group " + (groupData.group?.title || "") + ".");
      return groupData.group || null;
    } catch (error) {
      setStatus(error.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function openGroupFromCard(groupID) {
    const group = await openGroup(groupID);
    if (group?.is_member) {
      navigate(`/groups/${group.id}`);
    }
  }

  async function openGroupSpace(groupID) {
    const group = await openGroup(groupID);
    if (group && !group.is_member) {
      navigate("/groups", true);
    }
  }

  async function handleCreateGroup(event) {
    event.preventDefault();
    if (!groupForm.title.trim()) {
      setStatus("Group title is required.");
      return false;
    }

    setLoading(true);
    try {
      const data = await groupService.createGroup({
        title: groupForm.title,
        description: groupForm.description,
      });
      setGroupForm(initialGroupForm);
      await Promise.all([loadGroups(), loadMyGroups()]);
      if (data.group?.id) {
        await openGroup(data.group.id);
      }
      setStatus(data.message || "Group created.");
      return true;
    } catch (error) {
      setStatus(error.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGroupModalSubmit(event) {
    const didCreate = await handleCreateGroup(event);
    if (didCreate) {
      setIsCreateGroupOpen(false);
      navigate("/groups");
    }
  }

  async function handleRequestJoinGroup(groupID) {
    setLoading(true);
    try {
      const data = await groupService.requestJoinGroup(groupID);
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
      const data = await groupService.inviteToGroup(selectedGroup.id, { invited_user_id: targetUser.id });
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
      const data = await groupService.decideInvitation(invitationID, action);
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
      const data = await groupService.decideJoinRequest(requestID, action);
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

  async function handleCreateGroupEvent(event, targetGroupID = selectedGroup?.id) {
    event.preventDefault();
    if (!targetGroupID) {
      setStatus("Open a group first.");
      return false;
    }
    if (!groupEventForm.title.trim() || !groupEventForm.event_time.trim() || !groupEventForm.voting_duration_seconds) {
      setStatus("Event title, time, and voting duration are required.");
      return false;
    }

    setLoading(true);
    try {
      const data = await groupService.createGroupEvent(targetGroupID, {
        ...groupEventForm,
        voting_duration_seconds: Number(groupEventForm.voting_duration_seconds),
      });
      setGroupEventForm(initialGroupEventForm);
      if (Number(selectedGroup?.id) === Number(targetGroupID)) {
        await openGroup(targetGroupID);
      }
      setStatus(data.message || "Group event created.");
      return true;
    } catch (error) {
      setStatus(error.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateEventModalSubmit(event, groupID) {
    const didCreate = await handleCreateGroupEvent(event, groupID);
    if (didCreate) {
      setIsCreateEventOpen(false);
    }
  }

  async function handleCreateGroupPost(event, targetGroupID = selectedGroup?.id) {
    event.preventDefault();
    if (!targetGroupID) {
      setStatus("Open a group first.");
      return false;
    }
    if (!groupPostForm.content.trim() && !groupPostForm.image_file) {
      setStatus("Group post content or image is required.");
      return false;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("content", groupPostForm.content.trim());
      if (groupPostForm.image_file) {
        formData.append("image", groupPostForm.image_file);
      }
      const data = await groupService.createGroupPost(targetGroupID, formData);
      if (data.post && Number(selectedGroup?.id) === Number(targetGroupID)) {
        setSelectedGroupPosts((prev) => [data.post, ...prev]);
      } else if (Number(selectedGroup?.id) === Number(targetGroupID)) {
        await loadGroupPosts(targetGroupID);
      }
      setGroupPostForm(initialGroupPostForm);
      setStatus("Group post created.");
      return true;
    } catch (error) {
      setStatus(error.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateGroupPostModalSubmit(event, groupID) {
    const didCreate = await handleCreateGroupPost(event, groupID);
    if (didCreate) {
      setIsCreateGroupPostOpen(false);
    }
  }

  async function handleDeleteGroupPost(postID) {
    setLoading(true);
    try {
      await groupService.deleteGroupPost(postID);
      setSelectedGroupPosts((prev) => prev.filter((post) => Number(post.id) !== Number(postID)));
      setStatus("Group post deleted.");
      return true;
    } catch (error) {
      setStatus(error.message);
      return false;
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
      const data = await groupService.createGroupPostComment(postID, formData);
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
      const data = await groupService.respondEvent(eventID, { response });
      if (selectedGroup?.id) {
        const eventsData = await groupService.getGroupEvents(selectedGroup.id);
        setSelectedGroupEvents(eventsData.events || []);
      } else if (data.event) {
        setSelectedGroupEvents((prev) => prev.map((event) => (Number(event.id) === Number(eventID) ? data.event : event)));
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
      const data = await groupService.sendGroupMessage(selectedGroup.id, { content: groupChatForm.content });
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
      await loadPrivateConversations();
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

  async function openChatFromNotification(user) {
    await openChatWithUser(user);
    navigate("/messages");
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

  const authView =
    path === "/register" ? (
      <RegisterPage
        form={registerForm}
        loading={loading}
        status={visibleStatus}
        onChange={updateRegisterField}
        onSubmit={handleRegister}
        onNavigate={navigate}
      />
    ) : (
      <LoginPage
        form={loginForm}
        loading={loading}
        onChange={updateLoginField}
        onSubmit={handleLogin}
        onNavigate={navigate}
      />
    );

  let authedView;
  if (path === "/profile") {
    authedView = (
      <ProfilePage
        currentUser={currentUser}
        myProfile={myProfile}
        myPosts={myPosts}
        myFollowers={myFollowers}
        myFollowing={myFollowing}
        pendingRequests={pendingRequests}
        editProfileForm={editProfileForm}
        loading={loading}
        onEditProfileField={updateEditProfileField}
        onUpdateProfile={handleUpdateProfile}
        onDeletePost={handleDeletePost}
        onOpenPost={openPostDrawer}
        onRequestDecision={handleRequestDecision}
        onOpenProfile={(userID) => navigate(`/people/${userID}`)}
      />
    );
  } else if (profileListUserID && profileListType) {
    authedView = (
      <ProfileListPage
        currentUser={currentUser}
        title={profileListType === "followers" ? "Followers" : "Following"}
        users={profileList}
        loading={profileListLoading}
        onBack={() => navigate(`/people/${profileListUserID}`)}
        onOpenProfile={(userID) => navigate(`/people/${userID}`)}
        canManageSelectedFollowers={profileListType === "followers" && Number(profileListUserID) === Number(currentUser.id)}
        onToggleSelectedFollower={handleToggleSelectedFollower}
      />
    );
  } else if (groupSpaceID) {
    authedView = (
      <GroupSpacePage
        groupID={groupSpaceID}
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
        onBack={() => navigate("/groups")}
        onGroupEventChange={updateGroupEventField}
        onGroupPostChange={updateGroupPostField}
        onGroupPostCommentDraftChange={updateGroupPostCommentDraft}
        onGroupChatChange={updateGroupChatField}
        onGroupInviteLoginChange={setGroupInviteLogin}
        onInviteUser={handleInviteToGroup}
        onCreateEvent={handleCreateGroupEvent}
        onCreateGroupPost={handleCreateGroupPost}
        onDeleteGroupPost={handleDeleteGroupPost}
        onToggleGroupPostComments={toggleGroupPostComments}
        onCreateGroupPostComment={handleCreateGroupPostComment}
        onRespondEvent={handleEventResponse}
        onSendGroupChat={handleSendGroupMessage}
        onJoinRequestDecision={handleGroupJoinRequestDecision}
        onRequestJoin={handleRequestJoinGroup}
      />
    );
  } else if (path === "/groups") {
    authedView = (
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
        groupEventForm={groupEventForm}
        groupPostForm={groupPostForm}
        groupChatForm={groupChatForm}
        groupInviteLogin={groupInviteLogin}
        loading={loading}
        onGroupEventChange={updateGroupEventField}
        onGroupPostChange={updateGroupPostField}
        onGroupPostCommentDraftChange={updateGroupPostCommentDraft}
        onGroupChatChange={updateGroupChatField}
        onGroupInviteLoginChange={setGroupInviteLogin}
        onCloseGroup={closeGroup}
        onOpenGroup={openGroupFromCard}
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
    );
  } else if (path === "/messages") {
    authedView = (
      <ChatPage
        currentUser={currentUser}
        myFollowing={myFollowing}
        privateConversations={privateConversations}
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
    );
  } else if (profileDetailID) {
    authedView = (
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
    );
  } else if (postDetailID) {
    authedView = (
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
    );
  } else if (path === "/notifications") {
    authedView = (
      <NotificationsPage
        notifications={notifications}
        pendingRequests={pendingRequests}
        groupInvitations={groupInvitations}
        groupJoinRequests={groupJoinRequests}
        loading={loading}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onRequestDecision={handleRequestDecision}
        onInvitationDecision={handleGroupInvitationDecision}
        onJoinRequestDecision={handleGroupJoinRequestDecision}
        onOpenGroup={openGroupFromCard}
        onOpenProfile={(userID) => navigate(`/people/${userID}`)}
        onOpenPost={(postID) => navigate(`/post/${postID}`)}
        onOpenChat={openChatFromNotification}
      />
    );
  } else if (path === "/") {
    authedView = (
      <HomePage
        currentUser={currentUser}
        postForm={postForm}
        feed={feed}
        followTargetLogin={followTargetLogin}
        pendingRequests={pendingRequests}
        myFollowing={myFollowing}
        allUsers={allUsers}
        loading={loading}
        onPostChange={updatePostField}
        onCreatePost={handleCreatePost}
        onDeletePost={handleDeletePost}
        onOpenPost={openPostDrawer}
        onFollowTargetChange={setFollowTargetLogin}
        onFindProfile={handleFindProfile}
        onRequestDecision={handleRequestDecision}
        onFollowUser={(userID) => handleFollowProfile(userID, { refreshProfile: false })}
        onOpenProfile={(userID) => navigate(`/people/${userID}`)}
        isComposerOpen={isCreatePostOpen}
        onCloseCreatePost={() => setIsCreatePostOpen(false)}
      />
    );
  } else {
    authedView = <NotFoundPage onBack={() => navigate("/")} />;
  }

  return (
    <main className={currentUser ? "app-shell" : "auth-shell"}>
      {chatNotification ? (
        <ChatNotification notification={chatNotification} onDismiss={dismissChatNotification} />
      ) : null}
      {visibleStatus ? <StatusPill status={visibleStatus} /> : null}

      <ProtectedRoute currentUser={currentUser} fallback={authView}>
        {currentUser ? (
          <AppLayout
            currentUser={currentUser}
            path={path}
            unreadNotifications={unreadNotifications}
            loading={loading}
            onCreateGroup={openCreateGroupFromAction}
            onCreatePost={openCreatePostFromAction}
            onCreateEvent={openCreateEventFromAction}
            onNavigate={navigate}
            onLogout={handleLogout}
          >
            {authedView}
          </AppLayout>
        ) : (
          authedView
        )}
      </ProtectedRoute>

      {currentUser && isCreateGroupOpen ? (
        <CreateGroupModal
          form={groupForm}
          loading={loading}
          onChange={updateGroupFormField}
          onSubmit={handleCreateGroupModalSubmit}
          onClose={() => setIsCreateGroupOpen(false)}
        />
      ) : null}

      {currentUser && isCreatePostChoiceOpen ? (
        <CreatePostChoiceModal
          onGeneralPost={openGeneralPostComposer}
          onGroupPost={openGroupPostComposer}
          onClose={() => setIsCreatePostChoiceOpen(false)}
        />
      ) : null}

      {currentUser && isCreateGroupPostOpen ? (
        <CreateGroupPostModal
          groups={myGroups}
          form={groupPostForm}
          loading={loading}
          onChange={updateGroupPostField}
          onSubmit={handleCreateGroupPostModalSubmit}
          onClose={() => setIsCreateGroupPostOpen(false)}
        />
      ) : null}

      {currentUser && isCreateEventOpen ? (
        <CreateEventModal
          groups={myGroups}
          form={groupEventForm}
          loading={loading}
          onChange={updateGroupEventField}
          onSubmit={handleCreateEventModalSubmit}
          onClose={() => setIsCreateEventOpen(false)}
        />
      ) : null}

      {currentUser && openPostID && drawerPost ? (
        <PostDrawer
          post={drawerPost}
          postID={openPostID}
          currentUser={currentUser}
          loading={loading}
          comments={commentsByPost[openPostID] || []}
          draft={commentDrafts[openPostID] || { content: "", image_file: null }}
          commentsLoading={Boolean(commentLoading[openPostID])}
          onClose={closePostDrawer}
          onDeletePost={async (id) => {
            await handleDeletePost(id);
            closePostDrawer();
          }}
          onDraftChange={updateCommentDraft}
          onLoadComments={loadCommentsForPost}
          onSubmitComment={handleInlineCommentCreate}
        />
      ) : null}
    </main>
  );
}
