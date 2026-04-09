-- ── Automations v2 : offre expirante, points expirants, palier proche ─────────

-- Colonnes automation_configs
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS offer_expiring_enabled     INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS offer_expiring_reminder_days INTEGER NOT NULL DEFAULT 7;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS offer_expiring_second_reminder INTEGER NOT NULL DEFAULT 2;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS offer_expiring_subject     TEXT NOT NULL DEFAULT 'Plus que {days} jours, {firstName} — votre offre expire bientôt';
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS offer_expiring_message     TEXT NOT NULL DEFAULT 'Bonjour {firstName},\n\nVotre offre chez {shopName} arrive à expiration. Présentez cet email ou votre pass Wallet en caisse pour en profiter.';

ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS points_expiring_enabled    INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS points_expiring_warning_days INTEGER NOT NULL DEFAULT 30;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS points_expiring_subject    TEXT NOT NULL DEFAULT '{firstName}, vos {points} points expirent dans {days} jours — ne les perdez pas';
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS points_expiring_message    TEXT NOT NULL DEFAULT 'Bonjour {firstName},\n\nVous avez {points} points de fidélité chez {shopName} qui arrivent à expiration.\n\nVenez en boutique avant la date limite pour les utiliser !';

ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS tier_almost_enabled        INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS tier_almost_threshold      INTEGER NOT NULL DEFAULT 20;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS tier_almost_subject        TEXT NOT NULL DEFAULT '{firstName}, il vous manque seulement {remaining} points pour votre prochaine récompense 🏆';
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS tier_almost_message        TEXT NOT NULL DEFAULT 'Bonjour {firstName},\n\nVous êtes si proche de votre prochaine récompense chez {shopName} !\n\nEncore quelques visites et vous y êtes. Chaque passage compte.';

-- Tracking des rappels sur les vouchers
ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS expiry_reminder1_sent_at TEXT;
ALTER TABLE vouchers ADD COLUMN IF NOT EXISTS expiry_reminder2_sent_at TEXT;

-- Tracking tier-almost par client (stocke le points_cost du palier notifié)
ALTER TABLE customers ADD COLUMN IF NOT EXISTS tier_almost_notified_level INTEGER NOT NULL DEFAULT 0;

-- Tracking points-expiring (évite les envois en doublon)
ALTER TABLE customers ADD COLUMN IF NOT EXISTS points_expiring_sent_at TEXT;
