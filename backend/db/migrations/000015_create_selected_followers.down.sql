PRAGMA defer_foreign_keys = ON;

CREATE TABLE posts_old (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content    TEXT    NOT NULL,
    image_url  TEXT,
    privacy    TEXT    NOT NULL DEFAULT 'public'
                       CHECK (privacy IN ('public', 'followers', 'private')),
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now'))
);

INSERT INTO posts_old (id, user_id, content, image_url, privacy, created_at, updated_at)
SELECT
    id,
    user_id,
    content,
    image_url,
    CASE WHEN privacy = 'selected_followers' THEN 'followers' ELSE privacy END,
    created_at,
    updated_at
FROM posts;

DROP TABLE posts;

ALTER TABLE posts_old RENAME TO posts;

CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);

DROP INDEX IF EXISTS idx_selected_followers_follower_user_id;
DROP INDEX IF EXISTS idx_selected_followers_owner_user_id;
DROP TABLE IF EXISTS selected_followers;
