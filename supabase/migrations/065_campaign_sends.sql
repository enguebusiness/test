-- Migration 065 : tracking des envois individuels pour stats Resend (opened/clicked)

CREATE TABLE IF NOT EXISTS campaign_sends (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID        NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  shop_id     UUID        NOT NULL,
  customer_id UUID        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ajout idempotent de resend_id (la table a pu être créée sans cette colonne)
ALTER TABLE campaign_sends ADD COLUMN IF NOT EXISTS resend_id TEXT;

-- Contrainte UNIQUE sur resend_id (ignore si elle existe déjà)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'campaign_sends_resend_id_key'
      AND conrelid = 'campaign_sends'::regclass
  ) THEN
    ALTER TABLE campaign_sends ADD CONSTRAINT campaign_sends_resend_id_key UNIQUE (resend_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_campaign_sends_resend_id   ON campaign_sends (resend_id);
CREATE INDEX IF NOT EXISTS idx_campaign_sends_campaign_id ON campaign_sends (campaign_id);

NOTIFY pgrst, 'reload schema';
