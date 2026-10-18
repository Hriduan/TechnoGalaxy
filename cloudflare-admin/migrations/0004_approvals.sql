-- Additive approval workflow. Existing posts, credentials and schedules are retained.
CREATE TABLE IF NOT EXISTS editorial_control (
 id INTEGER PRIMARY KEY CHECK (id = 1), enabled INTEGER NOT NULL DEFAULT 0,
 revision INTEGER NOT NULL DEFAULT 1, updated_by TEXT, updated_at TEXT
);
INSERT OR IGNORE INTO editorial_control (id, enabled, revision) VALUES (1, 0, 1);
ALTER TABLE posts ADD COLUMN review_token TEXT;
ALTER TABLE posts ADD COLUMN review_state TEXT NOT NULL DEFAULT 'none';
ALTER TABLE posts ADD COLUMN review_version INTEGER;
ALTER TABLE posts ADD COLUMN review_action TEXT;
ALTER TABLE posts ADD COLUMN review_epoch INTEGER;
ALTER TABLE posts ADD COLUMN review_requested_at TEXT;
ALTER TABLE posts ADD COLUMN review_requested_by TEXT;
ALTER TABLE posts ADD COLUMN reviewed_by TEXT;
ALTER TABLE posts ADD COLUMN reviewed_at TEXT;
ALTER TABLE posts ADD COLUMN review_note TEXT;
CREATE INDEX IF NOT EXISTS posts_review ON posts(review_state, review_requested_at);
CREATE TABLE IF NOT EXISTS approval_audit (
 id TEXT PRIMARY KEY, action TEXT NOT NULL, actor_id TEXT NOT NULL,
 post_id TEXT, post_version INTEGER, created_at TEXT NOT NULL, details TEXT
);
