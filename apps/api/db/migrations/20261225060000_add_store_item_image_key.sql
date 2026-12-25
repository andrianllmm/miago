-- migrate:up
ALTER TABLE store_item ADD COLUMN image_key TEXT UNIQUE;

-- These files were saved to temporary disk and no longer exist.
UPDATE store_item SET image_url = NULL WHERE image_url LIKE '%/uploads/%';

-- migrate:down
ALTER TABLE store_item DROP COLUMN image_key;
