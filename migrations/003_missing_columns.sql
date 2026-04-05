-- Migration 003 : colonnes manquantes référencées par les routes migrées
-- SQLite ignore les ADD COLUMN si la colonne existe déjà (grâce à IF NOT EXISTS).
-- Toutes les colonnes sont optionnelles (nullable ou avec défaut).

-- automation_configs : consommables post-visite
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS consumable_enabled   INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS consumable_delay_days INTEGER NOT NULL DEFAULT 3;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS consumable_subject    TEXT;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS consumable_message    TEXT;

-- automation_configs : message post-séance (grooming)
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS post_session_enabled    INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS post_session_delay_hours INTEGER NOT NULL DEFAULT 24;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS post_session_subject     TEXT;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS post_session_message     TEXT;

-- automation_configs : anniversaire animal
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS pet_birthday_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS pet_birthday_subject  TEXT;
ALTER TABLE automation_configs ADD COLUMN IF NOT EXISTS pet_birthday_message  TEXT;

-- pets : suivi envoi email anniversaire (évite doublons)
ALTER TABLE pets ADD COLUMN IF NOT EXISTS pet_birthday_email_sent_year INTEGER;

-- appointments : photo avant séance + produits vendus + prix
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS session_photo_before_url TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS sold_product_ids         TEXT; -- JSON array
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS price_cents              INTEGER;

-- shops : secret webhook (SumUp, commandes externes)
ALTER TABLE shops ADD COLUMN IF NOT EXISTS webhook_secret TEXT;

-- visits : id de commande externe (webhook orders)
ALTER TABLE visits ADD COLUMN IF NOT EXISTS external_order_id TEXT;

-- campaigns : compteur d'envois
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS sent_count INTEGER NOT NULL DEFAULT 0;
