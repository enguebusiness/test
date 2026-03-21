-- Migration 020 : Système de récompenses personnalisées
--
-- Permet aux vendeuses de demander une offre sur-mesure pour un client,
-- et à l'admin de créer directement ou d'approuver/refuser ces demandes.
-- Les récompenses peuvent être immédiates ou déclenchées à une visite cible.

-- ─── Métadonnées sur les bons existants ──────────────────────────────────────
ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS reward_label TEXT,   -- label cadeau personnalisé
  ADD COLUMN IF NOT EXISTS source       TEXT DEFAULT 'auto';  -- auto / manual

-- Les bons manuels n'ont pas de visit_id
ALTER TABLE vouchers ALTER COLUMN visit_id DROP NOT NULL;

-- ─── Table des demandes ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS custom_promo_requests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id          UUID NOT NULL REFERENCES shops(id)     ON DELETE CASCADE,
  customer_id      UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  requested_by     UUID NOT NULL,  -- user_id de la vendeuse (ou admin)
  note             TEXT,           -- note optionnelle de la vendeuse

  -- pending : en attente de décision
  -- approved : approuvé, déclenchement différé à une visite
  -- rejected : refusé
  -- sent     : bon créé et envoyé
  status           TEXT NOT NULL DEFAULT 'pending',

  -- Rempli lors de l'approbation ou de la création directe
  reward_type      TEXT,           -- voucher_pct / gift
  discount_pct     INT,
  reward_label     TEXT,
  trigger_type     TEXT DEFAULT 'now',  -- now / at_visit
  trigger_at_visit INT,            -- visit_count cible (si at_visit)

  created_at       TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at      TIMESTAMPTZ,
  reviewed_by      UUID
);

CREATE INDEX IF NOT EXISTS custom_promo_requests_shop_status
  ON custom_promo_requests(shop_id, status);

-- Index partiel pour les déclenchements de visite
CREATE INDEX IF NOT EXISTS custom_promo_requests_trigger
  ON custom_promo_requests(customer_id, trigger_at_visit)
  WHERE status = 'approved' AND trigger_type = 'at_visit';
