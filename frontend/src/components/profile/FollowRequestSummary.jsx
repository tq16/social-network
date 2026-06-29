import { Avatar } from "../common/Avatar";

function requesterFromRequest(request) {
  const requester = request.requester || {};

  return {
    id: requester.id || request.requesterId || request.requester_id || request.followerId || request.follower_id || request.senderId || request.sender_id,
    username: requester.username || request.requester_username || request.username || "",
    email: requester.email || request.requester_email || request.email || "",
    first_name: requester.firstName || requester.first_name || request.requester_first_name || request.first_name || "",
    last_name: requester.lastName || requester.last_name || request.requester_last_name || request.last_name || "",
    nickname: requester.nickname || request.requester_nickname || request.nickname || "",
    avatar_url: requester.profileImage || requester.profile_image || requester.avatar_url || request.requester_avatar_url || request.avatar_url || "",
  };
}

function requesterLabel(requester) {
  return (
    requester.nickname ||
    requester.username ||
    (requester.id ? `User ID: ${requester.id}` : "") ||
    "Unknown user"
  );
}

export function FollowRequestSummary({ request }) {
  const requester = requesterFromRequest(request);
  const avatarUser = {
    ...requester,
    first_name: requester.first_name || requester.nickname || requester.username,
  };

  return (
    <div className="follow-request-summary">
      <Avatar user={avatarUser} className="small" />
      <p className="follow-request-message">
        <strong>{requesterLabel(requester)}</strong>
        <span>wants to follow you.</span>
      </p>
    </div>
  );
}
