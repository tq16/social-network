// Page left rail used by Home / Profile / Groups. Renders the profile summary
// card and any page-specific extra cards passed as children.
// (Renamed from the former Sidebar helper so "Sidebar" can be the global nav.)
import { ProfileHeader } from "../profile/ProfileHeader";

export function LeftRail({
  currentUser,
  followersCount = 0,
  followingCount = 0,
  onOpenFollowers,
  onOpenFollowing,
  children,
}) {
  return (
    <aside className="left-rail">
      <ProfileHeader
        user={currentUser}
        followersCount={followersCount}
        followingCount={followingCount}
        onOpenFollowers={onOpenFollowers}
        onOpenFollowing={onOpenFollowing}
      />
      {children}
    </aside>
  );
}
