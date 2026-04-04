-- Migration 065 : tracking des envois individuels pour stats Resend (opened/clicked)

CREATE TABLE IF NOT EXISTS campaign_sends (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID        NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  shop_id     UUID        NOT NULL,
  customer_id UUID        NOT NULL,
  resend_id   TEXT        NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_sends_resend_id   ON campaign_sends (resend_id);
CREATE INDEX IF NOT EXISTS idx_campaign_sends_campaign_id ON campaign_sends (campaign_id);

NOTIFY pgrst, 'reload schema';
