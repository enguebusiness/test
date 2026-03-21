-- Migration 015 : Type et libellé de récompense personnalisables
--
-- reward_type : 'voucher_pct' (bon de réduction %) ou 'gift' (cadeau/autre)
-- reward_label : libellé libre affiché dans les emails et l'UI (ex: "un cadeau surprise")
-- Si reward_type = 'gift', discount_pct du bon sera 0 et le libellé décrit la récompense.

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS reward_type TEXT NOT NULL DEFAULT 'voucher_pct'
  CHECK (reward_type IN ('voucher_pct', 'gift'));

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS reward_label TEXT;

COMMENT ON COLUMN shops.reward_type IS
  'Type de récompense : voucher_pct = bon de réduction %, gift = cadeau/autre au choix.';
COMMENT ON COLUMN shops.reward_label IS
  'Libellé libre de la récompense affiché dans les emails et sur la fiche cliente.';
