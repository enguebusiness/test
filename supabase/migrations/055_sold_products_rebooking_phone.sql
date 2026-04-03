-- 055: sold_product_ids sur appointments + téléphone rebooking sur shops
-- sold_product_ids : persiste les produits effectivement vendus (vs juste recommandés)
-- rebooking_phone  : numéro affiché dans le CTA email au lieu du lien de réservation en ligne

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS sold_product_ids UUID[] DEFAULT '{}';

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS rebooking_phone TEXT;
