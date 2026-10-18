CREATE TABLE IF NOT EXISTS correction_contact (
 id INTEGER PRIMARY KEY CHECK (id = 1),
 emails TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1,
 updated_by TEXT,
 updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO correction_contact (id, emails, revision, updated_at)
VALUES (1, '["rdxsiam717@gmail.com"]', 1, strftime('%Y-%m-%dT%H:%M:%fZ','now'));
