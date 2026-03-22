-- Migration 023 : Personnalisation du design carte Wallet par boutique

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS wallet_bg_color    TEXT DEFAULT '#1a1a2e',
  ADD COLUMN IF NOT EXISTS wallet_fg_color    TEXT DEFAULT '#ffffff',
  ADD COLUMN IF NOT EXISTS wallet_label_color TEXT DEFAULT '#e8c547',
  ADD COLUMN IF NOT EXISTS wallet_logo_url    TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS wallet_strip_url   TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS wallet_logo_text   TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS wallet_tagline     TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS wallet_program_name TEXT DEFAULT NULL;

COMMENT ON COLUMN shops.wallet_bg_color     IS 'Couleur de fond de la carte Wallet (hex, ex: #6B7A5C)';
COMMENT ON COLUMN shops.wallet_fg_color     IS 'Couleur du texte principal (hex)';
COMMENT ON COLUMN shops.wallet_label_color  IS 'Couleur des labels/sous-textes (hex)';
COMMENT ON COLUMN shops.wallet_logo_url     IS 'URL publique du logo (PNG transparent, idéalement 150x150)';
COMMENT ON COLUMN shops.wallet_strip_url    IS 'URL publique de la bannière (PNG, 1125x432 recommandé)';
COMMENT ON COLUMN shops.wallet_logo_text    IS 'Texte affiché à côté du logo (défaut : shops.name)';
COMMENT ON COLUMN shops.wallet_tagline      IS 'Sous-titre affiché sur la carte (ex: "The Place To Be")';
COMMENT ON COLUMN shops.wallet_program_name IS 'Nom du programme fidélité (ex: "Le Clan des So''Gourmands")';
