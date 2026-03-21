-- ============================================================
-- Migration 004 : Vendeuses, Campagnes, Push notifications
-- ============================================================

-- ─── Table : sellers (vendeuses par boutique) ────────────────────────────────
CREATE TABLE IF NOT EXISTS sellers (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id    UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, name)
);

COMMENT ON TABLE sellers IS 'Vendeuses de la boutique (sélection au login sur compte partagé)';

CREATE INDEX IF NOT EXISTS sellers_shop_idx ON sellers (shop_id, active);

ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sellers_admin_all"
  ON sellers FOR ALL
  TO authenticated
  USING (shop_id = get_current_shop_id())
  WITH CHECK (shop_id = get_current_shop_id());

-- ─── Ajout du champ added_by dans visits ────────────────────────────────────
ALTER TABLE visits ADD COLUMN IF NOT EXISTS added_by TEXT;

COMMENT ON COLUMN visits.added_by IS 'Prénom de la vendeuse ayant enregistré la visite';

-- ─── Table : push_subscriptions ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  shop_id      UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  endpoint     TEXT NOT NULL,
  p256dh       TEXT NOT NULL,
  auth         TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (customer_id, endpoint)
);

COMMENT ON TABLE push_subscriptions IS 'Abonnements Web Push des clients (pour notifications campagnes)';

CREATE INDEX IF NOT EXISTS push_subscriptions_shop_idx ON push_subscriptions (shop_id);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "push_admin_all"
  ON push_subscriptions FOR ALL
  TO authenticated
  USING (shop_id = get_current_shop_id())
  WITH CHECK (shop_id = get_current_shop_id());

-- ─── Table : campaigns ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  message        TEXT NOT NULL,
  target_tags    TEXT[] DEFAULT NULL,  -- NULL = tous les clients, sinon filtre par tag
  channel        TEXT NOT NULL DEFAULT 'email', -- 'email' | 'push' | 'both'
  sent_count     INT NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'draft', -- 'draft' | 'sent'
  sent_at        TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE campaigns IS 'Campagnes marketing envoyées par la gérante';
COMMENT ON COLUMN campaigns.target_tags IS 'NULL = tous les clients. Sinon, clients ayant au moins une visite avec ce tag.';

CREATE INDEX IF NOT EXISTS campaigns_shop_idx ON campaigns (shop_id, created_at DESC);

ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "campaigns_admin_all"
  ON campaigns FOR ALL
  TO authenticated
  USING (shop_id = get_current_shop_id())
  WITH CHECK (shop_id = get_current_shop_id());

-- ─── Séparation des rôles dans app_metadata ──────────────────────────────────
-- Lors du provisionnement, injecter dans app_metadata :
-- - Compte boutique (partagé) : { shop_id, role: "seller" }
-- - Compte admin (gérante)    : { shop_id, role: "admin" }
--
-- Adapter get_current_shop_id() pour les deux rôles :
CREATE OR REPLACE FUNCTION get_current_shop_id()
RETURNS UUID LANGUAGE SQL STABLE SECURITY DEFINER AS $$
  SELECT NULLIF(
    (auth.jwt() -> 'app_metadata' ->> 'shop_id'),
    ''
  )::UUID;
$$;

CREATE OR REPLACE FUNCTION is_admin_role()
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER AS $$
  SELECT (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin';
$$;

-- ─── Politique RLS renforcée pour campaigns (admin only) ─────────────────────
-- La politique campaigns_admin_all est déjà restrictive par shop_id.
-- La vérification du rôle 'admin' est faite au niveau applicatif.
