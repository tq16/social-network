CREATE TABLE IF NOT EXISTS private_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%S', 'now')),
    read_at TEXT,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    CHECK (sender_id <> receiver_id),
    CHECK (length(trim(content)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_private_messages_sender_id
    ON private_messages(sender_id);

CREATE INDEX IF NOT EXISTS idx_private_messages_receiver_id
    ON private_messages(receiver_id);

CREATE INDEX IF NOT EXISTS idx_private_messages_pair_created_at
    ON private_messages(sender_id, receiver_id, created_at DESC);
