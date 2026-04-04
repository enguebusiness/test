-- 059: Règles de mapping produit caisse → catégorie boutique
-- Quand un article "Robe fleurie bleue" arrive de SumUp,
-- le mot-clé "robe" matche la catégorie "Robe".

CREATE TABLE IF NOT EXISTS product_category_rules (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  category    TEXT NOT NULL,       -- le tag cible (ex: "Robe", "Haut", "Accessoire")
  keywords    TEXT[] NOT NULL,     -- mots-clés pour matcher (ex: {"robe", "dress", "jupe longue"})
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, category)
);
