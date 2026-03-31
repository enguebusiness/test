-- 048 — Prix de la prestation sur les rendez-vous (grooming)
ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS price_cents INTEGER;
