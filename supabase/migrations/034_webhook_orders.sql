-- Migration 034 : Intégration webhook commandes (live shopping, e-commerce)

-- ─── Clé secrète webhook par boutique ─────────────────────────────────────────
-- Générée automatiquement, affichée dans les réglages pour la copier dans Shopify/etc.
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS webhook_secret UUID NOT NULL DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX IF NOT EXISTS shops_webhook_secret_idx ON shops (webhook_secret);

-- ─── Source des visites ────────────────────────────────────────────────────────
-- 'in_store'     : passage enregistré manuellement via la tablette
-- 'online_order' : commande reçue via webhook (live shopping, e-commerce)
ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'in_store'
  CHECK (source IN ('in_store', 'online_order'));

-- ─── Idempotence des commandes ─────────────────────────────────────────────────
-- Évite d'enregistrer deux fois la même commande si le webhook est rejoué.
ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS external_order_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS visits_external_order_idx
  ON visits (shop_id, external_order_id)
  WHERE external_order_id IS NOT NULL;
