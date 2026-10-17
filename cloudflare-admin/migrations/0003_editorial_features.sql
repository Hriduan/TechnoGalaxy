-- Additive only: no existing articles, accounts or schedules are removed.
ALTER TABLE posts ADD COLUMN public_slug TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS posts_public_slug ON posts(public_slug) WHERE public_slug IS NOT NULL;
CREATE TABLE IF NOT EXISTS editorial_categories (slug TEXT PRIMARY KEY, label TEXT NOT NULL, short TEXT NOT NULL, description TEXT NOT NULL, accent TEXT NOT NULL, owner_id TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS student_offers (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, body TEXT NOT NULL, published_body TEXT, starts_at INTEGER NOT NULL DEFAULT 0, ends_at INTEGER, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
CREATE INDEX IF NOT EXISTS offers_owner ON student_offers(owner_id, updated_at);
CREATE TABLE IF NOT EXISTS traffic_days (day TEXT PRIMARY KEY, uniques INTEGER NOT NULL, page_views INTEGER NOT NULL, requests INTEGER NOT NULL, updated_at INTEGER NOT NULL);
