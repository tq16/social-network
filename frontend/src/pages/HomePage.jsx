// Home feed: profile rail, composer + timeline, people/connections rail.
import { LeftRail } from "../components/layout/LeftRail";
import { PostForm } from "../components/posts/PostForm";
import { FeedList } from "../components/posts/PostCard";
import { FollowPanel } from "../components/profile/FollowPanel";

export function HomePage({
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
      <LeftRail
        currentUser={currentUser}
        followersCount={myFollowers.length}
        followingCount={myFollowing.length}
        onOpenFollowers={() => onOpenFollowers(currentUser.id)}
        onOpenFollowing={() => onOpenFollowing(currentUser.id)}
      />

      <section className="feed-column">
        <PostForm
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
