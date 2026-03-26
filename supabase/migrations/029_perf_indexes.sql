-- ============================================================
-- Migration 029 : Index de performance — requêtes marketing & scale
-- ============================================================

-- Filtre ville dans les campagnes (store_location IS NOT NULL déjà filtré côté code)
CREATE INDEX IF NOT EXISTS visits_shop_location_idx
  ON visits (shop_id, store_location)
  WHERE store_location IS NOT NULL;

-- Ciblage par tags dans les campagnes (.overlaps → opérateur &&)
CREATE INDEX IF NOT EXISTS visits_tags_gin_idx
  ON visits USING gin (tags);

-- Historique client (fiche client : visits triées par date DESC)
CREATE INDEX IF NOT EXISTS visits_customer_created_idx
  ON visits (customer_id, created_at DESC);

-- Comptage d'audience avec filtre unsubscribed_at
-- (complète l'index 003 qui ne couvre pas unsubscribed_at)
CREATE INDEX IF NOT EXISTS customers_shop_opted_unsub_idx
  ON customers (shop_id, opted_in, unsubscribed_at)
  WHERE opted_in = true AND unsubscribed_at IS NULL;

-- Push subscriptions : envoi push par segment
CREATE INDEX IF NOT EXISTS push_subscriptions_shop_customer_idx
  ON push_subscriptions (shop_id, customer_id);
