-- ── Roue de la Fortune ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS wheel_campaigns (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  title       TEXT        NOT NULL DEFAULT 'Roue de la Fortune',
  -- prizes: [{label, description?, weight, color}]  weight est relatif (normalisé à 100 au moment de l'envoi)
  prizes      JSONB       NOT NULL DEFAULT '[]',
  status      TEXT        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'closed')),
  sent_count  INT         NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wheel_spins (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id       UUID        NOT NULL REFERENCES wheel_campaigns(id) ON DELETE CASCADE,
  customer_id       UUID        NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  shop_id           UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  token             TEXT        NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  prize_index       INT,
  prize_label       TEXT,
  prize_description TEXT,
  spun_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wheel_spins_token_idx    ON wheel_spins(token);
CREATE INDEX IF NOT EXISTS wheel_spins_customer_idx ON wheel_spins(customer_id);
CREATE INDEX IF NOT EXISTS wheel_spins_campaign_idx ON wheel_spins(campaign_id);
CREATE INDEX IF NOT EXISTS wheel_campaigns_shop_idx ON wheel_campaigns(shop_id);
