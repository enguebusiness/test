-- Photo prise avant la séance (pour email avant/après)
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS session_photo_before_url TEXT;
