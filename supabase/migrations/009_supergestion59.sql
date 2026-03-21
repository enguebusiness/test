-- ─── Extension du schéma boutiques pour la gestion multi-tenant ──────────────

-- Kill switch : suspension immédiate sans suppression des données
ALTER TABLE shops ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;

-- Suivi facturation
ALTER TABLE shops ADD COLUMN IF NOT EXISTS setup_paid BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS plan_start_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE shops ADD COLUMN IF NOT EXISTS plan_price_cents INT NOT NULL DEFAULT 8900; -- 89,00 €
ALTER TABLE shops ADD COLUMN IF NOT EXISTS admin_user_id UUID; -- auth.users.id de l'admin principal
ALTER TABLE shops ADD COLUMN IF NOT EXISTS notes TEXT;         -- notes internes Hooklab

-- Index pour les requêtes MRR
CREATE INDEX IF NOT EXISTS shops_active_plan_idx ON shops (active, plan_start_at);


-- ─── Feature flags ────────────────────────────────────────────────────────────
-- shop_id NULL = flag global (toutes les boutiques)
-- shop_id spécifique = override per-boutique

CREATE TABLE IF NOT EXISTS feature_flags (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  flag_name   TEXT        NOT NULL,
  shop_id     UUID        REFERENCES shops(id) ON DELETE CASCADE,
  enabled     BOOLEAN     NOT NULL DEFAULT false,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unicité : un seul état par flag par boutique (NULL = global)
CREATE UNIQUE INDEX IF NOT EXISTS feature_flags_global_idx
  ON feature_flags (flag_name) WHERE shop_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS feature_flags_shop_idx
  ON feature_flags (flag_name, shop_id) WHERE shop_id IS NOT NULL;

-- Flags prédéfinis (désactivés par défaut)
INSERT INTO feature_flags (flag_name, enabled, description) VALUES
  ('wallet_apple',   true,  'Cartes Apple Wallet'),
  ('wallet_google',  true,  'Cartes Google Wallet'),
  ('campaigns',      true,  'Module campagnes marketing'),
  ('sms_module',     false, 'Module SMS (bêta)'),
  ('ai_insights',    false, 'Recommandations IA (bêta)')
ON CONFLICT DO NOTHING;

-- RLS : les admins de boutique peuvent lire leurs flags + les globaux
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "shop_members_read_flags"
  ON feature_flags FOR SELECT
  USING (shop_id IS NULL OR shop_id = get_current_shop_id());


-- ─── Configuration système ────────────────────────────────────────────────────
-- Stocke les paramètres globaux de l'infrastructure (certificat Apple, version, etc.)

CREATE TABLE IF NOT EXISTS system_config (
  key        TEXT        PRIMARY KEY,
  value      TEXT        NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Valeurs initiales
INSERT INTO system_config (key, value) VALUES
  ('apple_cert_expires_at', '2026-01-01'),   -- à mettre à jour avec la vraie date
  ('app_version',           '1.0.0'),
  ('resend_monthly_limit',  '3000')          -- quota gratuit Resend
ON CONFLICT DO NOTHING;

-- Pas de RLS sur system_config : lecture uniquement via service_role (supergestion59)
