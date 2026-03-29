-- 043 — Suivi envoi email anniversaire animal
ALTER TABLE pets
  ADD COLUMN IF NOT EXISTS pet_birthday_email_sent_year INTEGER DEFAULT NULL;
