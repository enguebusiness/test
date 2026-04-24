-- Planning des campagnes manuelles : dates prévues, statuts, alertes opérateur
CREATE TABLE IF NOT EXISTS campaign_calendar (
  id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  shop_id         TEXT NOT NULL,
  planned_date    TEXT NOT NULL,  -- YYYY-MM-DD
  title           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'planned', -- planned | preparing | ready | sent
  campaign_id     TEXT,           -- NULL tant que la campagne n'est pas construite
  notes           TEXT,
  alert_sent_at   TEXT,           -- timestamp ISO de l'alerte opérateur J-10
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_campaign_calendar_shop   ON campaign_calendar(shop_id);
CREATE INDEX IF NOT EXISTS idx_campaign_calendar_date   ON campaign_calendar(planned_date);
