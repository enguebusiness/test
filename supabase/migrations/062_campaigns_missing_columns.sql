-- Migration 062 : colonnes manquantes sur campaigns
-- La table campaigns existait avant 057 (CREATE TABLE IF NOT EXISTS = no-op).
-- On ajoute les colonnes absentes et on recharge le schema cache PostgREST.

ALTER TABLE campaigns
  ADD COLUMN IF NOT EXISTS channels TEXT[] DEFAULT '{email}',
  ADD COLUMN IF NOT EXISTS timing   JSONB   DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS stats    JSONB   DEFAULT '{"sent":0,"opened":0,"clicked":0,"redeemed":0,"revenue_cents":0}',
  ADD COLUMN IF NOT EXISTS template_id UUID,
  ADD COLUMN IF NOT EXISTS sent_at   TIMESTAMPTZ;

-- Recharge le schema cache PostgREST (évite "column not found in schema cache")
NOTIFY pgrst, 'reload schema';
