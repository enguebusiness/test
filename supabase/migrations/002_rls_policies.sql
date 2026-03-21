-- ============================================================
-- Migration 002 : Politiques Row Level Security (RLS)
-- ============================================================
-- Architecture :
-- - Les admins de boutique ont shop_id dans app_metadata (JWT)
-- - Le service_role (Edge Functions, API admin) bypasse le RLS
-- - Les clients non-authentifiés n'ont aucun accès

-- ─── Activer RLS sur toutes les tables ──────────────────────────────────────
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;

-- ─── Politique helper : extrait shop_id depuis le JWT ───────────────────────
-- Les admins sont créés via le script de provisionnement avec app_metadata.shop_id
-- app_metadata est contrôlé par le service_role uniquement (non modifiable par l'utilisateur)
CREATE OR REPLACE FUNCTION get_current_shop_id()
RETURNS UUID LANGUAGE SQL STABLE SECURITY DEFINER AS $$
  SELECT NULLIF(
    (auth.jwt() -> 'app_metadata' ->> 'shop_id'),
    ''
  )::UUID;
$$;

-- ─── shops ──────────────────────────────────────────────────────────────────
-- Lecture : admin voit uniquement sa boutique
CREATE POLICY "shops_admin_select"
  ON shops FOR SELECT
  TO authenticated
  USING (id = get_current_shop_id());

-- Modification : admin peut modifier sa boutique (slug et id immuables)
CREATE POLICY "shops_admin_update"
  ON shops FOR UPDATE
  TO authenticated
  USING (id = get_current_shop_id())
  WITH CHECK (id = get_current_shop_id());

-- INSERT / DELETE : service_role uniquement (provisionnement)

-- ─── customers ──────────────────────────────────────────────────────────────
-- L'admin gère tous les clients de SA boutique
CREATE POLICY "customers_admin_all"
  ON customers FOR ALL
  TO authenticated
  USING (shop_id = get_current_shop_id())
  WITH CHECK (shop_id = get_current_shop_id());

-- ─── visits ─────────────────────────────────────────────────────────────────
CREATE POLICY "visits_admin_all"
  ON visits FOR ALL
  TO authenticated
  USING (shop_id = get_current_shop_id())
  WITH CHECK (shop_id = get_current_shop_id());

-- ─── vouchers ───────────────────────────────────────────────────────────────
CREATE POLICY "vouchers_admin_all"
  ON vouchers FOR ALL
  TO authenticated
  USING (shop_id = get_current_shop_id())
  WITH CHECK (shop_id = get_current_shop_id());

-- ─── Notes de sécurité ──────────────────────────────────────────────────────
-- 1. Le service_role (SUPABASE_SERVICE_ROLE_KEY) bypasse automatiquement le RLS
--    - Utilisé dans : lib/supabase/admin.ts, Edge Functions
--    - Ne jamais exposer cette clé côté client
--
-- 2. Les clients (customers) ne sont PAS des utilisateurs Supabase Auth
--    - Ils sont identifiés par leur email + shop_id uniquement
--    - L'opt-in RGPD se fait via lien signé HMAC sans session
--
-- 3. Les routes API Next.js utilisent le client server (getSupabaseServerClient)
--    - Le RLS filtre automatiquement selon shop_id dans le JWT
--    - Les routes admin (provisionnement, opt-in) utilisent getSupabaseAdminClient
