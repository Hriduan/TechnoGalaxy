ALTER TABLE student_offers ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
UPDATE student_offers
SET sort_order = (
  SELECT COUNT(*)
  FROM student_offers AS ranked
  WHERE ranked.deleted_at IS NULL
    AND (
      ranked.updated_at > student_offers.updated_at
      OR (ranked.updated_at = student_offers.updated_at AND ranked.id < student_offers.id)
    )
)
WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS offers_public_order ON student_offers(sort_order, updated_at);
CREATE TABLE IF NOT EXISTS student_offer_order (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  revision INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO student_offer_order (id, revision) VALUES (1, 1);
