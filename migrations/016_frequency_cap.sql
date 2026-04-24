-- frequency_cap_30d existe déjà depuis migration 004 avec DEFAULT 0
-- Corriger les boutiques encore à 0 pour éviter de bloquer tous les envois
UPDATE shops SET frequency_cap_30d = 3 WHERE frequency_cap_30d = 0;

-- File d'attente emails différés (clients au cap)
CREATE TABLE IF NOT EXISTS email_queue (
  id                TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  shop_id           TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  campaign_id       TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  customer_id       TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  estimated_send_at TEXT,
  expires_at        TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'queued',
  sent_at           TEXT,
  queued_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_email_queue_shop     ON email_queue(shop_id, status);
CREATE INDEX IF NOT EXISTS idx_email_queue_customer ON email_queue(customer_id, status);
