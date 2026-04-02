-- Migration : système de points fidélité (1 € = 1 point)
-- À exécuter dans Supabase SQL Editor avant le déploiement

-- 1. Solde de points sur la fiche cliente
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS points_balance INT NOT NULL DEFAULT 0;

-- 2. Historique des transactions (earn / redeem / adjust)
CREATE TABLE IF NOT EXISTS points_transactions (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id    UUID        NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  appointment_id UUID        REFERENCES appointments(id) ON DELETE SET NULL,
  type           TEXT        NOT NULL CHECK (type IN ('earn', 'redeem', 'adjust')),
  points         INT         NOT NULL,
  label          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_points_txn_customer
  ON points_transactions(shop_id, customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_points_txn_appointment
  ON points_transactions(appointment_id)
  WHERE appointment_id IS NOT NULL;

-- 3. Catalogue de récompenses par boutique
CREATE TABLE IF NOT EXISTS loyalty_rewards (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  points_cost INT         NOT NULL,
  sort_order  INT         NOT NULL DEFAULT 0,
  active      BOOLEAN     NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_rewards_shop
  ON loyalty_rewards(shop_id, active, points_cost);

-- 4. Récompenses par défaut pour toutes les boutiques grooming actives
INSERT INTO loyalty_rewards (shop_id, name, points_cost, sort_order)
  SELECT id, 'Friandise offerte', 100, 1
  FROM shops WHERE shop_type = 'grooming' AND active = true;

INSERT INTO loyalty_rewards (shop_id, name, points_cost, sort_order)
  SELECT id, 'Shampoing offert', 150, 2
  FROM shops WHERE shop_type = 'grooming' AND active = true;

INSERT INTO loyalty_rewards (shop_id, name, points_cost, sort_order)
  SELECT id, 'Bon de réduction -10€', 200, 3
  FROM shops WHERE shop_type = 'grooming' AND active = true;
