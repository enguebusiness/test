-- 058: Champs engagement client pour orchestration canal
-- Permet au moteur de décider automatiquement : email, wallet, les deux, ou rien.

-- ── Tracking engagement par canal ────────────────────────────────────────────
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS last_email_opened_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_email_clicked_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_wallet_viewed_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_campaign_sent_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS messages_7d             INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS messages_30d            INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS score_email             INT NOT NULL DEFAULT 50,  -- 0-100
  ADD COLUMN IF NOT EXISTS score_wallet            INT NOT NULL DEFAULT 50,  -- 0-100
  ADD COLUMN IF NOT EXISTS preferred_channel       TEXT;  -- 'email' | 'wallet' | null (auto)

-- ── Réglages orchestration par boutique ──────────────────────────────────────
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS channel_auto_enabled    BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS channel_fallback_hours  INT NOT NULL DEFAULT 48,
  ADD COLUMN IF NOT EXISTS frequency_cap_7d        INT NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS frequency_cap_30d       INT NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS stop_on_purchase_days   INT NOT NULL DEFAULT 3;

-- ── Log d'envoi pour le frequency capping ────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaign_sends (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  campaign_id     UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  channel         TEXT NOT NULL,  -- 'email' | 'apple_wallet' | 'google_wallet'
  sent_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  opened_at       TIMESTAMPTZ,
  clicked_at      TIMESTAMPTZ,
  converted_at    TIMESTAMPTZ,  -- achat dans les X jours après envoi
  UNIQUE (campaign_id, customer_id, channel)
);

CREATE INDEX IF NOT EXISTS idx_campaign_sends_customer ON campaign_sends (customer_id, sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaign_sends_shop ON campaign_sends (shop_id, sent_at DESC);
