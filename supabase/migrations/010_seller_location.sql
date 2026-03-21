-- ============================================================
-- Migration 010 : Localisation des vendeuses par point de vente
-- ============================================================

-- Localisation de la vendeuse (ex: "Valenciennes", "Reims")
-- NULL = non renseigné (boutique mono-site)
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS location TEXT;

-- Localisation enregistrée sur la visite (dénormalisée depuis sellers.location)
-- Permet le filtrage marketing post-hoc même si la vendeuse change de boutique
ALTER TABLE visits ADD COLUMN IF NOT EXISTS store_location TEXT;

-- Index pour les requêtes marketing "clients de Valenciennes"
CREATE INDEX IF NOT EXISTS visits_store_location_idx ON visits (shop_id, store_location)
  WHERE store_location IS NOT NULL;
