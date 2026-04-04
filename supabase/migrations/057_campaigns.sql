-- 057: Table campagnes unifiées (ponctuelles + automatiques)
-- Enveloppe scheduled_campaigns + automation_configs dans un modèle unique.

CREATE TABLE IF NOT EXISTS campaigns (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL DEFAULT 'ponctuelle',   -- 'ponctuelle' | 'automatique'
  objective     TEXT NOT NULL DEFAULT 'fideliser',    -- 'fideliser' | 'reactiver' | 'promouvoir' | 'recompenser' | 'anniversaire'
  status        TEXT NOT NULL DEFAULT 'draft',        -- 'draft' | 'scheduled' | 'active' | 'paused' | 'completed'

  -- Audience
  segment_type  TEXT,           -- 'nouveau' | 'actif' | 'vip' | 'a_relancer' | 'perdu' | 'gros_panier' | 'tous'
  segment_rules JSONB,          -- filtres custom si segment_type = null

  -- Offre
  offer         JSONB DEFAULT '{}',
  -- { title, message, code, discount_type, discount_value, valid_from, valid_to }

  -- Canaux
  channels      TEXT[] DEFAULT '{email}',  -- 'email', 'apple_wallet', 'google_wallet'

  -- Timing
  timing        JSONB DEFAULT '{}',
  -- ponctuelle: { immediate: true } ou { scheduled_at: "2026-04-10T10:00:00Z" }
  -- automatique: { trigger: "inactivity_days", trigger_value: 45 }

  -- Stats
  stats         JSONB DEFAULT '{"sent":0,"opened":0,"clicked":0,"redeemed":0,"revenue_cents":0}',

  -- Meta
  template_id   UUID,           -- lien vers un modèle email (futur)
  sent_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_shop_status ON campaigns (shop_id, status);
