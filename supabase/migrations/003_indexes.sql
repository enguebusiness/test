-- ============================================================
-- Migration 003 : Index de performance supplémentaires
-- ============================================================

-- Note : requiert l'extension pg_trgm (avant les index qui l'utilisent)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Statistiques mensuelles (rapport cron)
-- date_trunc sur TIMESTAMPTZ est STABLE, pas IMMUTABLE → index sur colonnes brutes à la place
CREATE INDEX IF NOT EXISTS visits_shop_created_month_idx
  ON visits (shop_id, created_at DESC);

CREATE INDEX IF NOT EXISTS customers_shop_optin_idx
  ON customers (shop_id, opted_in, created_at DESC);

-- Recherche client par email et prénom (avec ILIKE)
CREATE INDEX IF NOT EXISTS customers_email_trgm_idx
  ON customers USING gin (email gin_trgm_ops);

CREATE INDEX IF NOT EXISTS customers_firstname_trgm_idx
  ON customers USING gin (first_name gin_trgm_ops);

-- Vouchers actifs (non utilisés) par boutique
-- NOW() n'est pas IMMUTABLE → prédicat partiel sur redeemed_at uniquement
CREATE INDEX IF NOT EXISTS vouchers_active_idx
  ON vouchers (shop_id, customer_id, expires_at)
  WHERE redeemed_at IS NULL;
