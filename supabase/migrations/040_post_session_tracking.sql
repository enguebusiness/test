-- 040 — Post-session email tracking
-- Colonnes pour savoir quand un RDV a été terminé et si les emails ont été envoyés

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS completed_at                  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS post_session_email_sent_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS consumable_email_sent_at     TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS appointments_completed_at_idx
  ON appointments(completed_at)
  WHERE completed_at IS NOT NULL;
