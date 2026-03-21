-- ─── Table : demandes de suppression RGPD ────────────────────────────────────
-- Permet à un vendeur de demander la suppression d'un client.
-- L'admin approuve → suppression dure (CASCADE) ; rejet → motif conservé.
-- Le dossier de demande est conservé même après suppression du client (audit RGPD).

CREATE TABLE IF NOT EXISTS deletion_requests (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id          UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  -- NULL après suppression effective du client (ON DELETE SET NULL)
  customer_id      UUID        REFERENCES customers(id) ON DELETE SET NULL,
  -- Snapshot RGPD : données conservées pour la traçabilité
  customer_email   TEXT        NOT NULL,
  customer_name    TEXT,
  -- Qui a fait la demande
  requested_by     UUID,                    -- auth.users.id du vendeur
  requested_by_name TEXT,
  reason           TEXT,
  -- Cycle de vie
  status           TEXT        NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at      TIMESTAMPTZ,
  reviewed_by      UUID                     -- auth.users.id de l'admin
);

-- Index pour le badge sidebar (compte les 'pending' par boutique rapidement)
CREATE INDEX IF NOT EXISTS deletion_requests_shop_status_idx
  ON deletion_requests (shop_id, status);

-- ─── RLS ─────────────────────────────────────────────────────────────────────
ALTER TABLE deletion_requests ENABLE ROW LEVEL SECURITY;

-- Lecture : tout membre de la boutique
CREATE POLICY "shop_members_select_deletion_requests"
  ON deletion_requests FOR SELECT
  USING (shop_id = get_current_shop_id());

-- Insertion : tout membre de la boutique (vendeurs et admins)
CREATE POLICY "shop_members_insert_deletion_requests"
  ON deletion_requests FOR INSERT
  WITH CHECK (shop_id = get_current_shop_id());

-- Mise à jour (approve/reject) : admins uniquement
CREATE POLICY "admins_update_deletion_requests"
  ON deletion_requests FOR UPDATE
  USING (shop_id = get_current_shop_id() AND is_admin_role());
