-- Colonnes de personnalisation de la carte Wallet (Apple Wallet / Google Wallet)
-- Stockées au niveau boutique (global, pas par template)

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS wallet_primary_color TEXT,
  ADD COLUMN IF NOT EXISTS wallet_logo_url      TEXT,
  ADD COLUMN IF NOT EXISTS wallet_strip_url     TEXT;
