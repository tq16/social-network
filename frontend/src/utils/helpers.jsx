// Pure, dependency-free helpers and shared constants used across the app.
// Moved out of App.jsx unchanged so behavior is identical.

export const CHAT_PAGE_SIZE = 10;

export const HIDDEN_STATUS_MESSAGES = new Set([
  "Checking current session...",
  "No active session.",
  "Session restored.",
  "Session is active.",
]);

export const HIDDEN_STATUS_PREFIXES = [
  "Loaded ",
  "Opened ",
  "New message in ",
  "New private message received.",
];

const DEVELOPMENT_ABOUT_ME_PATTERN =
  /^Development test account \d{2} for social graph, privacy, posts, and messaging flows\.$/;

// ─── Initial form shapes ────────────────────────────────────────────────────
export const initialRegisterForm = {
  email: "",
  password: "",
  first_name: "",
  last_name: "",
  date_of_birth: "",
  avatar_file: null,
  nickname: "",
  about_me: "",
  is_private: false,
};

export const initialLoginForm = {
  login: "",
  password: "",
};

export const initialPostForm = {
  content: "",
  image_file: null,
  privacy: "public",
  selected_followers: "",
};

export const initialChatForm = {
  target_login: "",
  target_user_id: "",
  content: "",
};

export const initialGroupForm = {
  title: "",
  description: "",
};

export const initialGroupEventForm = {
  title: "",
  description: "",
  event_time: "",
  voting_duration_seconds: "3600",
};

export const initialGroupChatForm = {
  content: "",
};

export const initialGroupPostForm = {
  content: "",
  image_file: null,
};

// ─── Routing / display helpers ──────────────────────────────────────────────
export function getCurrentPath() {
  return window.location.pathname || "/";
}

export function displayName(user) {
  if (!user) {
    return "Unknown user";
  }
  return user.nickname || `${user.first_name} ${user.last_name}`.trim() || user.email || "Unknown user";
}

export function initials(user) {
  if (!user) {
    return "?";
  }
  return `${user.first_name?.[0] || ""}${user.last_name?.[0] || ""}`.toUpperCase() || "?";
}

export function userLabel(user) {
  if (!user) {
    return "Unknown user";
  }
  return user.nickname || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email || "Unknown user";
}

export function normalizeAboutMe(value) {
  if (!value) {
    return "";
  }

  const aboutMe = String(value);
  return DEVELOPMENT_ABOUT_ME_PATTERN.test(aboutMe.trim()) ? "" : aboutMe;
}

export function displayAboutMe(value) {
  return normalizeAboutMe(value) || "no bio yet";
}

export function formatDateOfBirth(dateOfBirth) {
  if (!dateOfBirth) {
    return "N/A";
  }

  return String(dateOfBirth).split("T")[0];
}

export function shouldShowStatus(status) {
  if (!status) {
    return false;
  }
  if (HIDDEN_STATUS_MESSAGES.has(status)) {
    return false;
  }
  return !HIDDEN_STATUS_PREFIXES.some((prefix) => status.startsWith(prefix));
}

export function postAuthorLabel(post, currentUser = null) {
  if (currentUser && Number(post.user_id) === Number(currentUser.id)) {
    return displayName(currentUser);
  }
  return post.author_name || post.nickname || post.email || "Unknown user";
}

export function commentAuthorLabel(comment, currentUser = null) {
  if (currentUser && Number(comment.user_id) === Number(currentUser.id)) {
    return displayName(currentUser);
  }
  return comment.author_name || comment.nickname || comment.email || "Unknown user";
}

export function postAvatarUser(post, currentUser) {
  if (currentUser && Number(post.user_id) === Number(currentUser.id)) {
    return currentUser;
  }
  return {
    first_name: postAuthorLabel(post, currentUser),
    avatar_url: post.avatar_url || post.author_avatar_url || "",
  };
}

export function commentAvatarUser(comment, currentUser) {
  if (currentUser && Number(comment.user_id) === Number(currentUser.id)) {
    return currentUser;
  }
  return {
    first_name: commentAuthorLabel(comment, currentUser),
    avatar_url: comment.avatar_url || comment.author_avatar_url || "",
  };
}

export function formatDate(value) {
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
