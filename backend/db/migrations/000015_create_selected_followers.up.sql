PRAGMA defer_foreign_keys = ON;

CREATE TABLE IF NOT EXISTS selected_followers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_user_id INTEGER NOT NULL,
    follower_user_id INTEGER NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (owner_user_id, follower_user_id),
    CHECK (owner_user_id <> follower_user_id),
    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (follower_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (follower_user_id, owner_user_id)
        REFERENCES followers(follower_id, followed_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_selected_followers_owner_user_id
    ON selected_followers(owner_user_id);

CREATE INDEX IF NOT EXISTS idx_selected_followers_follower_user_id
    ON selected_followers(follower_user_id);

CREATE TABLE posts_new (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content    TEXT    NOT NULL,
    image_url  TEXT,
    privacy    TEXT    NOT NULL DEFAULT 'public'
                       CHECK (privacy IN ('public', 'followers', 'private', 'selected_followers')),
    created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    updated_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now'))
);

INSERT INTO posts_new (id, user_id, content, image_url, privacy, created_at, updated_at)
SELECT id, user_id, content, image_url, privacy, created_at, updated_at
FROM posts;

DROP TABLE posts;

ALTER TABLE posts_new RENAME TO posts;

CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
