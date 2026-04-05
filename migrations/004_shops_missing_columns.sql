-- Migration 004 : colonnes manquantes dans la table shops

ALTER TABLE shops ADD COLUMN visit_tags               TEXT;          -- JSON array de tags
ALTER TABLE shops ADD COLUMN reward_type              TEXT;          -- 'percent' | 'amount' | 'custom'
ALTER TABLE shops ADD COLUMN reward_label             TEXT;          -- libellé affiché
ALTER TABLE shops ADD COLUMN channel_auto_enabled     INTEGER NOT NULL DEFAULT 0;
ALTER TABLE shops ADD COLUMN channel_fallback_hours   INTEGER NOT NULL DEFAULT 48;
ALTER TABLE shops ADD COLUMN frequency_cap_7d         INTEGER NOT NULL DEFAULT 0;
ALTER TABLE shops ADD COLUMN frequency_cap_30d        INTEGER NOT NULL DEFAULT 0;
ALTER TABLE shops ADD COLUMN stop_on_purchase_days    INTEGER NOT NULL DEFAULT 0;
ALTER TABLE shops ADD COLUMN rebooking_phone          TEXT;
ALTER TABLE shops ADD COLUMN email_header_banner_url  TEXT;
ALTER TABLE shops ADD COLUMN wallet_primary_color     TEXT;
