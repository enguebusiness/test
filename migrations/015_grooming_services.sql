-- photo_url sur les animaux
ALTER TABLE pets ADD COLUMN photo_url TEXT;

-- Prestations configurables par boutique de toilettage
CREATE TABLE IF NOT EXISTS grooming_services (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  shop_id      TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 60,
  active       INTEGER NOT NULL DEFAULT 1,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_grooming_services_shop ON grooming_services(shop_id, active);
