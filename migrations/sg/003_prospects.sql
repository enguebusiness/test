-- Prospects / contacts commerciaux (cartes de visite, etc.)

-- Campagnes superadmin
CREATE TABLE IF NOT EXISTS sg_campaigns (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  name       TEXT NOT NULL,
  subject    TEXT NOT NULL,
  maily_json TEXT,              -- JSON Maily editor content
  status     TEXT NOT NULL DEFAULT 'draft',  -- draft | sent
  sent_at    TEXT,
  sent_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS prospects (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  first_name     TEXT,              -- chiffré
  last_name      TEXT,              -- chiffré
  email          TEXT,              -- chiffré
  phone          TEXT,              -- chiffré
  company        TEXT,
  job_title      TEXT,
  source         TEXT NOT NULL DEFAULT 'manuel',  -- 'carte_main' | 'carte_posée' | 'manuel'
  notes          TEXT,
  opted_in       INTEGER NOT NULL DEFAULT 0,
  unsubscribed_at TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_prospects_created ON prospects(created_at DESC);

-- Envois de communications (newsletter superadmin)
CREATE TABLE IF NOT EXISTS sg_campaign_sends (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  campaign_id  TEXT NOT NULL REFERENCES sg_campaigns(id) ON DELETE CASCADE,
  prospect_id  TEXT NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  resend_id    TEXT,
  sent_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
