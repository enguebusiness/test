-- 045 — Destinataires de campagne + photos animaux

-- Stocker les IDs des destinataires au moment de l'envoi
ALTER TABLE campaigns
  ADD COLUMN IF NOT EXISTS recipient_ids UUID[] DEFAULT NULL;

-- Photo de l'animal (toilettage)
ALTER TABLE pets
  ADD COLUMN IF NOT EXISTS photo_url TEXT;
