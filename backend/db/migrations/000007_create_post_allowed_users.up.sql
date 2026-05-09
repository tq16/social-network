CREATE TABLE IF NOT EXISTS post_allowed_users (
    post_id         INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    allowed_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    PRIMARY KEY (post_id, allowed_user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_allowed_users_allowed_user_id
    ON post_allowed_users(allowed_user_id);
