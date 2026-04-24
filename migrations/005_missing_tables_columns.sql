-- Migration 005 : tables et colonnes manquantes détectées au runtime

-- pos_connections : colonnes de synchronisation
ALTER TABLE pos_connections ADD COLUMN last_synced_at TEXT;
ALTER TABLE pos_connections ADD COLUMN token_expires_at TEXT;
ALTER TABLE pos_connections ADD COLUMN updated_at TEXT;

-- loyalty_rewards : ordre d'affichage
ALTER TABLE loyalty_rewards ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

-- booking_prices : tarifs des séances (grooming / booking)
CREATE TABLE IF NOT EXISTS booking_prices (
  id              TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  shop_id         TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  service         TEXT    NOT NULL,
  price_cents     INTEGER NOT NULL DEFAULT 0,
  require_payment INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE(shop_id, service)
);
