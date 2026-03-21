-- Migration 019 : Expiration des bons portée à 90 jours (au lieu de 30)
--
-- 30 jours est trop court pour une cliente qui revient une fois par mois.
-- 90 jours donne le temps de faire un achat au rythme normal.

-- ─── Bons existants non expirés : recalculer à partir de issued_at ───────────
UPDATE vouchers
SET expires_at = issued_at + INTERVAL '90 days'
WHERE redeemed_at IS NULL
  AND expires_at > NOW();

-- ─── Bons déjà expirés non utilisés : étendre aussi (bonne foi) ─────────────
UPDATE vouchers
SET expires_at = issued_at + INTERVAL '90 days'
WHERE redeemed_at IS NULL
  AND expires_at <= NOW()
  AND issued_at > NOW() - INTERVAL '90 days'; -- émis il y a moins de 90j

-- ─── Nouvelle valeur par défaut pour les prochains bons ─────────────────────
ALTER TABLE vouchers
  ALTER COLUMN expires_at SET DEFAULT NOW() + INTERVAL '90 days';
