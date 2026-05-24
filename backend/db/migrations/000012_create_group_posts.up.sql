CREATE TABLE IF NOT EXISTS group_posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content    TEXT,
    image_url  TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    CHECK (length(trim(COALESCE(content, ''))) > 0 OR image_url IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_group_posts_group_id
    ON group_posts(group_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_group_posts_user_id
    ON group_posts(user_id);

CREATE TABLE IF NOT EXISTS group_post_comments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id    INTEGER NOT NULL REFERENCES group_posts(id) ON DELETE CASCADE,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content    TEXT,
    image_url  TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    CHECK (length(trim(COALESCE(content, ''))) > 0 OR image_url IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_group_post_comments_post_id
    ON group_post_comments(post_id, created_at ASC, id ASC);
