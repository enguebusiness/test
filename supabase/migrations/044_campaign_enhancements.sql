-- Migration 044 : Enrichissements campagnes marketing
-- - image_url, scheduled_at, open_count sur campaigns
-- - loyalty_milestone + reward_unlocked sur automation_configs
-- - loyalty_milestone_notified_count sur customers
-- - reward_email_sent_at sur vouchers

ALTER TABLE campaigns
  ADD COLUMN IF NOT EXISTS image_url    TEXT,
  ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS open_count   INT NOT NULL DEFAULT 0;

COMMENT ON COLUMN campaigns.image_url    IS 'URL image optionnelle incluse dans l''email';
COMMENT ON COLUMN campaigns.scheduled_at IS 'Date/heure d''envoi planifié (status=scheduled)';
COMMENT ON COLUMN campaigns.open_count   IS 'Nombre d''ouvertures email via pixel tracking';

-- Automatisation : palier fidélité
ALTER TABLE automation_configs
  ADD COLUMN IF NOT EXISTS loyalty_milestone_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS loyalty_milestone_visits  INT     NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS loyalty_milestone_subject TEXT    NOT NULL DEFAULT 'Félicitations — {visits} passages ! 🎉',
  ADD COLUMN IF NOT EXISTS loyalty_milestone_message TEXT    NOT NULL DEFAULT 'Bonjour {firstName}, vous venez d''atteindre {visits} passages chez {shopName}. Merci pour votre fidélité !';

-- Automatisation : récompense débloquée
ALTER TABLE automation_configs
  ADD COLUMN IF NOT EXISTS reward_unlocked_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reward_unlocked_subject TEXT    NOT NULL DEFAULT 'Votre récompense vous attend ! 🎁',
  ADD COLUMN IF NOT EXISTS reward_unlocked_message TEXT    NOT NULL DEFAULT 'Bonjour {firstName}, votre carte de fidélité chez {shopName} est complète. Votre récompense vous attend en boutique !';

-- Tracking : dernier palier notifié (évite les doublons)
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS loyalty_milestone_notified_count INT NOT NULL DEFAULT 0;

-- Tracking : email récompense déjà envoyé
ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS reward_email_sent_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS vouchers_reward_email_idx
  ON vouchers (shop_id, issued_at DESC)
  WHERE reward_email_sent_at IS NULL;

-- Fonction RPC pour incrémenter open_count (appelée par le pixel de tracking)
CREATE OR REPLACE FUNCTION increment_campaign_open(campaign_id UUID)
RETURNS void LANGUAGE SQL SECURITY DEFINER AS $$
  UPDATE campaigns SET open_count = open_count + 1 WHERE id = campaign_id;
$$;
