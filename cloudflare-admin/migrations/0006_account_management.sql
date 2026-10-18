CREATE TABLE IF NOT EXISTS account_management (
 id INTEGER PRIMARY KEY CHECK(id=1),
 revision INTEGER NOT NULL DEFAULT 1,
 overrides TEXT NOT NULL DEFAULT '[]',
 write_token TEXT NOT NULL DEFAULT '',
 updated_by TEXT,
 updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO account_management(id,revision,overrides,updated_at) VALUES(1,1,'[]',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
CREATE TABLE IF NOT EXISTS account_audit (
 id TEXT PRIMARY KEY,
 action TEXT NOT NULL,
 actor_id TEXT NOT NULL,
 account_id TEXT NOT NULL,
 created_at TEXT NOT NULL
);
