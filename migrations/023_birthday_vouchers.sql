-- Migration 023 : bons anniversaire générés automatiquement à l'envoi de l'email
CREATE TABLE IF NOT EXISTS birthday_vouchers (
  id          TEXT PRIMARY KEY,
  shop_id     TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  label       TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  used_at     TEXT,
  used_by     TEXT
);

CREATE INDEX IF NOT EXISTS idx_bv_shop_customer ON birthday_vouchers(shop_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_bv_shop_expires  ON birthday_vouchers(shop_id, expires_at);
