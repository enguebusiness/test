-- Migration 022 : filtre ville sur les campagnes marketing
-- Permet de cibler les clientes d'une ville spécifique (via store_location des visites)

ALTER TABLE campaigns
  ADD COLUMN IF NOT EXISTS target_city TEXT DEFAULT NULL;

COMMENT ON COLUMN campaigns.target_city IS
  'Filtre ville : NULL = toutes les villes. Sinon, seules les clientes ayant visité ce store_location sont ciblées.';
