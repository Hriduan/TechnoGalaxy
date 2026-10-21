-- Additive runtime controls. Existing articles, dates, offers, accounts and consent choices are untouched.
CREATE TABLE IF NOT EXISTS site_runtime (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);
INSERT OR IGNORE INTO site_runtime (key, value, revision, updated_at)
VALUES ('ads-policy', '{"enabled":true}', 1, unixepoch() * 1000);
INSERT OR IGNORE INTO site_runtime (key, value, revision, updated_at)
VALUES ('news-catalog', '[]', 1, 0);