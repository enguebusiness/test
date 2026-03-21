-- ============================================================
-- Migration 001 : Schéma initial Récurrence par Hooklab
-- ============================================================

-- Extension UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Table : shops ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shops (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                    TEXT UNIQUE NOT NULL,
  name                    TEXT NOT NULL,
  admin_email             TEXT NOT NULL,
  theme                   JSONB NOT NULL DEFAULT '{}',
  lat                     NUMERIC(10, 7),
  lng                     NUMERIC(10, 7),
  visit_reward_threshold  INT NOT NULL DEFAULT 10,
  visit_cooldown_hours    INT NOT NULL DEFAULT 3,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE shops IS 'Boutiques clientes (multi-tenant)';
COMMENT ON COLUMN shops.slug IS 'Identifiant URL-friendly unique (ex: boutique-martin)';
COMMENT ON COLUMN shops.theme IS 'Configuration thème white-label sérialisée en JSON';
COMMENT ON COLUMN shops.lat IS 'Latitude GPS pour Apple Wallet géolocalisation';
COMMENT ON COLUMN shops.lng IS 'Longitude GPS pour Apple Wallet géolocalisation';

-- ─── Table : customers ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id                 UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  email                   TEXT NOT NULL,
  first_name              TEXT,
  last_name               TEXT,
  phone                   TEXT,
  opted_in                BOOLEAN NOT NULL DEFAULT FALSE,
  opted_in_at             TIMESTAMPTZ,
  unsubscribed_at         TIMESTAMPTZ,
  marketing_accepted      BOOLEAN NOT NULL DEFAULT FALSE,
  apple_push_token        TEXT,
  google_wallet_object_id TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, email)
);

COMMENT ON TABLE customers IS 'Clients inscrits au programme de fidélité';
COMMENT ON COLUMN customers.opted_in IS 'Double opt-in RGPD confirmé via lien email';
COMMENT ON COLUMN customers.marketing_accepted IS 'Consentement communications marketing';
COMMENT ON COLUMN customers.apple_push_token IS 'Token APNs pour mise à jour du pass Apple Wallet';

-- Index de performance
CREATE INDEX IF NOT EXISTS customers_shop_email_idx ON customers (shop_id, email);
CREATE INDEX IF NOT EXISTS customers_shop_created_idx ON customers (shop_id, created_at DESC);

-- ─── Table : visits ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visits (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id   UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  tags          TEXT[] NOT NULL DEFAULT '{}',
  visit_count   INT NOT NULL DEFAULT 0,  -- Dénormalisé : total visites au moment de l'insertion
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE visits IS 'Historique des passages en boutique (sans montant - non logiciel de caisse)';
COMMENT ON COLUMN visits.tags IS 'Catégories d articles vus/achetés (ex: {robe, haut})';
COMMENT ON COLUMN visits.visit_count IS 'Compteur total dénormalisé au moment de la visite';

-- Index de performance
CREATE INDEX IF NOT EXISTS visits_customer_created_idx ON visits (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS visits_shop_created_idx ON visits (shop_id, created_at DESC);

-- ─── Index anti-fraude (base de données) ────────────────────────────────────
-- PostgreSQL exige IMMUTABLE pour les expressions d'index.
-- extract(epoch from timestamptz) est STABLE, pas IMMUTABLE.
-- Solution standard : wrapper IMMUTABLE qui asserte explicitement l'immutabilité.
CREATE OR REPLACE FUNCTION antifraud_time_bucket(ts TIMESTAMPTZ)
RETURNS BIGINT LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT (extract(epoch from ts)::bigint / 10800)
$$;

COMMENT ON FUNCTION antifraud_time_bucket(TIMESTAMPTZ) IS
  'Bucket de 3h pour l index anti-fraude (10800 = 3 × 3600 secondes)';

CREATE UNIQUE INDEX IF NOT EXISTS visits_antifraud_3h_idx
  ON visits (shop_id, customer_id, antifraud_time_bucket(created_at));

COMMENT ON INDEX visits_antifraud_3h_idx IS 'Anti-fraude : 1 visite max par fenêtre de 3h par client';

-- ─── Table : vouchers ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vouchers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id   UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  visit_id      UUID NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  code          TEXT UNIQUE NOT NULL DEFAULT upper(substring(gen_random_uuid()::TEXT FROM 1 FOR 8)),
  discount_pct  INT NOT NULL DEFAULT 20,
  issued_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  redeemed_at   TIMESTAMPTZ,
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '30 days',
  UNIQUE (shop_id, customer_id, visit_id)  -- Un seul bon par visite déclencheuse
);

COMMENT ON TABLE vouchers IS 'Bons de réduction générés à la 10ème visite (et multiples)';
COMMENT ON COLUMN vouchers.code IS 'Code alphanumérique unique pour consommation en boutique';
COMMENT ON COLUMN vouchers.redeemed_at IS 'NULL = non utilisé, sinon date d utilisation';

-- Index de performance
CREATE INDEX IF NOT EXISTS vouchers_customer_idx ON vouchers (customer_id, issued_at DESC);
CREATE INDEX IF NOT EXISTS vouchers_code_active_idx ON vouchers (code) WHERE redeemed_at IS NULL;
CREATE INDEX IF NOT EXISTS vouchers_shop_active_idx ON vouchers (shop_id, issued_at DESC) WHERE redeemed_at IS NULL;

-- ─── Trigger : compteur de visites + création automatique de bons ────────────
CREATE OR REPLACE FUNCTION handle_visit_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count INT;
  v_threshold INT;
BEGIN
  -- Récupère le seuil de récompense de la boutique
  SELECT visit_reward_threshold INTO v_threshold
  FROM shops WHERE id = NEW.shop_id;

  v_threshold := COALESCE(v_threshold, 10);

  -- Compte le total des visites APRÈS insertion (BEFORE trigger, la ligne n'est pas encore en DB)
  SELECT COUNT(*) + 1 INTO v_count
  FROM visits
  WHERE customer_id = NEW.customer_id AND shop_id = NEW.shop_id;

  -- Dénormalise le compteur sur la nouvelle ligne
  NEW.visit_count := v_count;

  -- Crée automatiquement un bon à chaque multiple du seuil
  IF v_count % v_threshold = 0 THEN
    INSERT INTO vouchers (shop_id, customer_id, visit_id, discount_pct)
    VALUES (NEW.shop_id, NEW.customer_id, NEW.id, 20)
    ON CONFLICT (shop_id, customer_id, visit_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_visit_insert
  BEFORE INSERT ON visits
  FOR EACH ROW EXECUTE FUNCTION handle_visit_insert();

COMMENT ON FUNCTION handle_visit_insert() IS
  'Dénormalise visit_count et crée automatiquement un bon à chaque 10ème visite';
