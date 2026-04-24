-- Migration 003 : colonnes manquantes référencées par les routes migrées
-- Pas de IF NOT EXISTS (non supporté sur SQLite < 3.37).
-- Le système de migration ne rejoue jamais une version déjà appliquée.

-- automation_configs : consommables post-visite
ALTER TABLE automation_configs ADD COLUMN consumable_enabled   INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN consumable_delay_days INTEGER NOT NULL DEFAULT 3;
ALTER TABLE automation_configs ADD COLUMN consumable_subject    TEXT;
ALTER TABLE automation_configs ADD COLUMN consumable_message    TEXT;

-- automation_configs : message post-séance (grooming)
ALTER TABLE automation_configs ADD COLUMN post_session_enabled    INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN post_session_delay_hours INTEGER NOT NULL DEFAULT 24;
ALTER TABLE automation_configs ADD COLUMN post_session_subject     TEXT;
ALTER TABLE automation_configs ADD COLUMN post_session_message     TEXT;

-- automation_configs : anniversaire animal
ALTER TABLE automation_configs ADD COLUMN pet_birthday_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN pet_birthday_subject  TEXT;
ALTER TABLE automation_configs ADD COLUMN pet_birthday_message  TEXT;

-- pets : suivi envoi email anniversaire (évite doublons)
ALTER TABLE pets ADD COLUMN pet_birthday_email_sent_year INTEGER;

-- appointments : photo avant séance + produits vendus + prix
ALTER TABLE appointments ADD COLUMN session_photo_before_url TEXT;
ALTER TABLE appointments ADD COLUMN sold_product_ids         TEXT;
ALTER TABLE appointments ADD COLUMN price_cents              INTEGER;

-- shops : secret webhook (SumUp, commandes externes)
ALTER TABLE shops ADD COLUMN webhook_secret TEXT;

-- visits : id de commande externe (webhook orders)
ALTER TABLE visits ADD COLUMN external_order_id TEXT;

-- campaigns : compteur d'envois
ALTER TABLE campaigns ADD COLUMN sent_count INTEGER NOT NULL DEFAULT 0;
