  -- Migration 032 : Système multi-règles de fidélité
  -- Remplace les colonnes reward_* sur shops par une table reward_rules dédiée.
  -- Chaque boutique peut avoir plusieurs règles ciblant différents segments.

  -- ─── Table des règles ─────────────────────────────────────────────────────────
  CREATE TABLE reward_rules (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id                 UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name                    TEXT NOT NULL,
    is_default              BOOLEAN NOT NULL DEFAULT false,
    priority                INT NOT NULL DEFAULT 0,

    segment_type            TEXT NOT NULL DEFAULT 'all'
                            CHECK (segment_type IN ('all', 'dormant', 'loyal', 'vip_spend', 'new')),
    segment_threshold       INT,

    visit_threshold         INT NOT NULL DEFAULT 10,
    reward_type             TEXT NOT NULL DEFAULT 'voucher_pct'
                            CHECK (reward_type IN ('voucher_pct', 'voucher_fixed', 'gift')),
    reward_pct              INT,
    reward_amount_euros     INT,
    reward_min_purchase_euros INT,
    reward_label            TEXT,

    active                  BOOLEAN NOT NULL DEFAULT true,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  CREATE INDEX reward_rules_shop_idx ON reward_rules (shop_id, active);

  -- ─── Historique des modifications ────────────────────────────────────────────
  CREATE TABLE reward_rules_history (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id     UUID REFERENCES reward_rules(id) ON DELETE SET NULL,
    shop_id     UUID NOT NULL,
    changed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    action      TEXT NOT NULL CHECK (action IN ('created', 'updated', 'deleted')),
    snapshot    JSONB NOT NULL
  );

  CREATE INDEX reward_rules_history_shop_idx ON reward_rules_history (shop_id, changed_at DESC);

  -- ─── Lien voucher → règle ─────────────────────────────────────────────────────
  ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS reward_rule_id UUID REFERENCES reward_rules(id) ON DELETE SET NULL;

  -- ─── Migration des règles existantes ─────────────────────────────────────────
  -- Crée une règle "Programme standard" pour chaque boutique depuis ses paramètres actuels.
  INSERT INTO reward_rules (
    shop_id, name, is_default, segment_type,
    visit_threshold, reward_type, reward_pct, reward_amount_euros,
    reward_min_purchase_euros, reward_label, priority, active
  )
  SELECT
    id,
    'Programme standard',
    true,
    'all',
    COALESCE(visit_reward_threshold, 10),
    CASE
      WHEN COALESCE(reward_type, 'voucher_pct') = 'voucher_fixed' THEN 'voucher_fixed'
      WHEN COALESCE(reward_type, 'voucher_pct') = 'gift'          THEN 'gift'
      ELSE 'voucher_pct'
    END,
    CASE WHEN COALESCE(reward_type, 'voucher_pct') = 'voucher_pct'
      THEN COALESCE(visit_reward_discount_pct, 20) ELSE NULL END,
    CASE WHEN COALESCE(reward_type, 'voucher_pct') = 'voucher_fixed'
      THEN reward_amount_euros ELSE NULL END,
    CASE WHEN COALESCE(reward_type, 'voucher_pct') = 'voucher_fixed'
      THEN reward_min_purchase_euros ELSE NULL END,
    reward_label,
    0,
    true
  FROM shops;

  -- ─── Suppression du trigger de création de bons ───────────────────────────────
  -- La création des bons est désormais gérée par l'API (api/visits/route.ts).
  DROP TRIGGER IF EXISTS on_visit_voucher ON visits;
  DROP FUNCTION IF EXISTS handle_visit_voucher();
