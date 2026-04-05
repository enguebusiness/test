-- Segments personnalisés par boutique (conditions dynamiques)
-- Stockés en JSONB dans la table shops pour éviter une table dédiée

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS custom_segments JSONB NOT NULL DEFAULT '[]'::jsonb;
