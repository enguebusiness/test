-- 050 — SMS : opt-in client + logs par boutique

-- Colonnes sur customers
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS sms_opted_in     BOOLEAN     NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sms_opted_in_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS phone_normalized TEXT;

-- Table de logs pour comptabiliser les envois par boutique/mois
CREATE TABLE IF NOT EXISTS sms_logs (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id      UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id  UUID        REFERENCES customers(id) ON DELETE SET NULL,
  sent_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  message_type TEXT        NOT NULL,  -- 'appointment_reminder' | 'marketing' | ...
  to_phone     TEXT        NOT NULL,  -- E.164 (+33XXXXXXXXX)
  status       TEXT        NOT NULL DEFAULT 'sent'  -- 'sent' | 'failed'
);

CREATE INDEX IF NOT EXISTS sms_logs_shop_month ON sms_logs (shop_id, sent_at);
