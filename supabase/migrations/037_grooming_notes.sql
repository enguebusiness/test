-- Migration 037 : Notes de soin par visite (toilettage)

ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS grooming_notes TEXT,
  ADD COLUMN IF NOT EXISTS coat_condition  TEXT;
-- coat_condition : 'bon' | 'moyen' | 'mauvais' | 'a_revoir'
