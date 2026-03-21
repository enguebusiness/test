-- ============================================================
-- Migration 003 : Index de performance supplémentaires
-- ============================================================

-- Statistiques mensuelles (rapport cron)
CREATE INDEX IF NOT EXISTS visits_shop_month_idx
  ON visits (shop_id, date_trunc('month', created_at));

CREATE INDEX IF NOT EXISTS customers_shop_optin_idx
  ON customers (shop_id, opted_in, created_at DESC);

-- Recherche client par email (avec ILIKE)
CREATE INDEX IF NOT EXISTS customers_email_trgm_idx
  ON customers USING gin (email gin_trgm_ops);

-- Note : requiert l'extension pg_trgm
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Vouchers actifs (non expirés, non utilisés) par boutique
CREATE INDEX IF NOT EXISTS vouchers_active_idx
  ON vouchers (shop_id, customer_id)
  WHERE redeemed_at IS NULL AND expires_at > NOW();
