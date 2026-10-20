-- Additive: preserves every publication date, article body and URL.
ALTER TABLE posts ADD COLUMN published_modified_at TEXT;
UPDATE posts SET published_modified_at = json_extract(source_json, '$.dateModified')
WHERE source_json IS NOT NULL AND json_valid(source_json) AND published_at IS NOT NULL;
