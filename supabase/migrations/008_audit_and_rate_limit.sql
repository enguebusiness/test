-- ─── Table : journal d'audit des actions sensibles ───────────────────────────
-- Conserve une trace immuable de toutes les opérations à impact RGPD.
-- Pas de RLS en écriture côté applicatif : seul le service_role peut écrire
-- (via getSupabaseAdminClient). Les admins peuvent lire leurs propres logs.

CREATE TABLE IF NOT EXISTS audit_logs (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id       UUID,                    -- auth.users.id de l'auteur (NULL = système)
  user_role     TEXT,                    -- 'admin' | 'seller' | 'system'
  action        TEXT        NOT NULL,    -- ex: 'customer.delete', 'voucher.redeem'
  resource_type TEXT,                    -- 'customer', 'voucher', 'deletion_request'
  resource_id   TEXT,                    -- UUID de la ressource concernée
  metadata      JSONB,                   -- données contextuelles (nom, email snapshot...)
  ip            TEXT,                    -- IP de la requête
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Les logs ne se modifient jamais — pas de UPDATE, pas de DELETE applicatif
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Lecture : admin de la boutique uniquement
CREATE POLICY "admins_select_audit_logs"
  ON audit_logs FOR SELECT
  USING (shop_id = get_current_shop_id() AND is_admin_role());

-- Écriture : service_role uniquement (pas de policy INSERT → bloqué pour les users JWT)
-- L'application écrit via getSupabaseAdminClient() qui bypass RLS.

-- Index pour les requêtes courantes
CREATE INDEX IF NOT EXISTS audit_logs_shop_created_idx
  ON audit_logs (shop_id, created_at DESC);

CREATE INDEX IF NOT EXISTS audit_logs_shop_action_idx
  ON audit_logs (shop_id, action, created_at DESC);


-- ─── Trigger : log automatique des suppressions de clients ───────────────────
-- Déclenché par le trigger PostgreSQL, indépendamment de l'application.
-- Fournit un filet de sécurité même si le code applicatif est contourné.

CREATE OR REPLACE FUNCTION log_customer_delete()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  recent_deletes INT;
BEGIN
  -- Insérer le log de suppression
  INSERT INTO audit_logs (shop_id, user_role, action, resource_type, resource_id, metadata)
  VALUES (
    OLD.shop_id,
    'system',
    'customer.delete',
    'customer',
    OLD.id::TEXT,
    jsonb_build_object(
      'email',      OLD.email,
      'name',       COALESCE(OLD.last_name || ' ' || OLD.first_name, OLD.email),
      'visit_count', OLD.visit_count,
      'trigger',    'postgresql'
    )
  );

  -- Détecter une suppression en masse : >3 clients supprimés en 5 minutes pour cette boutique
  SELECT COUNT(*) INTO recent_deletes
  FROM audit_logs
  WHERE shop_id = OLD.shop_id
    AND action = 'customer.delete'
    AND created_at >= NOW() - INTERVAL '5 minutes';

  IF recent_deletes >= 3 THEN
    -- Insérer une alerte dans les logs (l'application peut surveiller action = 'alert.mass_delete')
    INSERT INTO audit_logs (shop_id, user_role, action, resource_type, metadata)
    VALUES (
      OLD.shop_id,
      'system',
      'alert.mass_delete',
      'customer',
      jsonb_build_object(
        'count',   recent_deletes,
        'window',  '5 minutes',
        'trigger', 'postgresql'
      )
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN OLD;
END;
$$;

CREATE TRIGGER trg_log_customer_delete
  AFTER DELETE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION log_customer_delete();


-- ─── Table : rate limit (sliding window par clé) ─────────────────────────────
-- Utilisée par lib/rate-limit.ts pour limiter les API sensibles.
-- Nettoyage automatique via un index partiel + purge périodique.

CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  key         TEXT        NOT NULL,     -- ex: 'register:shop_abc' ou 'delete-approve:shop_abc'
  hits        INT         NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (key, window_start)
);

-- Purge des fenêtres expirées (à appeler périodiquement ou dans la fonction de check)
CREATE OR REPLACE FUNCTION purge_expired_rate_limits(window_seconds INT DEFAULT 60)
RETURNS VOID LANGUAGE sql SECURITY DEFINER AS $$
  DELETE FROM rate_limit_buckets
  WHERE window_start < NOW() - (window_seconds || ' seconds')::INTERVAL;
$$;
