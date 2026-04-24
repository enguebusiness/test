-- ─── Migration 006 : synchronisation schéma Supabase → SQLite ────────────────
-- Toutes les colonnes et tables présentes dans les migrations Supabase
-- (001–068) mais absentes des migrations SQLite (001–005).
-- Migrations run once — no IF NOT EXISTS on ALTER TABLE ADD COLUMN.

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : shops
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 014 : remise configurable (% affiché sur le bon)
ALTER TABLE shops ADD COLUMN visit_reward_discount_pct INTEGER NOT NULL DEFAULT 20;

-- Supabase 031 : récompense montant fixe
ALTER TABLE shops ADD COLUMN reward_amount_euros       REAL;
ALTER TABLE shops ADD COLUMN reward_min_purchase_euros REAL;

-- Supabase 060 : configurations templates email (JSON)
ALTER TABLE shops ADD COLUMN template_configs          TEXT;   -- JSON

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : customers
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 044 : suivi palier fidélité notifié
ALTER TABLE customers ADD COLUMN loyalty_milestone_notified_count INTEGER NOT NULL DEFAULT 0;

-- Supabase 050 : opt-in SMS + téléphone normalisé
ALTER TABLE customers ADD COLUMN sms_opted_in     INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN sms_opted_in_at  TEXT;
ALTER TABLE customers ADD COLUMN phone_normalized TEXT;

-- Supabase 051 : notes libres sur la fiche client
ALTER TABLE customers ADD COLUMN notes TEXT;

-- Supabase 058 : tracking engagement canal pour orchestration
ALTER TABLE customers ADD COLUMN last_email_opened_at  TEXT;
ALTER TABLE customers ADD COLUMN last_email_clicked_at TEXT;
ALTER TABLE customers ADD COLUMN last_wallet_viewed_at TEXT;
ALTER TABLE customers ADD COLUMN last_campaign_sent_at TEXT;
ALTER TABLE customers ADD COLUMN messages_7d           INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN messages_30d          INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN score_email           INTEGER NOT NULL DEFAULT 50;
ALTER TABLE customers ADD COLUMN score_wallet          INTEGER NOT NULL DEFAULT 50;
ALTER TABLE customers ADD COLUMN preferred_channel     TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : visits
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 034 : source de la visite (manuelle vs commande webhook)
ALTER TABLE visits ADD COLUMN source TEXT NOT NULL DEFAULT 'in_store';

-- Supabase 056 : montant exact en centimes + items POS (JSON)
ALTER TABLE visits ADD COLUMN amount_cents INTEGER;
ALTER TABLE visits ADD COLUMN items        TEXT;   -- JSON [{name, quantity, price_cents}]

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : vouchers
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 044 : suivi envoi email de récompense
ALTER TABLE vouchers ADD COLUMN reward_email_sent_at TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : campaigns
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 044 : image, envoi planifié, compteur ouvertures
ALTER TABLE campaigns ADD COLUMN image_url    TEXT;
ALTER TABLE campaigns ADD COLUMN scheduled_at TEXT;
ALTER TABLE campaigns ADD COLUMN open_count   INTEGER NOT NULL DEFAULT 0;

-- Supabase 045 : liste des destinataires au moment de l'envoi (JSON array)
ALTER TABLE campaigns ADD COLUMN recipient_ids TEXT;   -- JSON array of IDs

-- Supabase 057/063 : statistiques d'envoi (JSON) + template lié + updated_at
ALTER TABLE campaigns ADD COLUMN stats       TEXT DEFAULT '{"sent":0,"opened":0,"clicked":0,"redeemed":0,"revenue_cents":0}';
ALTER TABLE campaigns ADD COLUMN template_id TEXT;
ALTER TABLE campaigns ADD COLUMN updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'));

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : campaign_sends
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 058 : canal d'envoi + tracking ouvertures / clics / conversions
ALTER TABLE campaign_sends ADD COLUMN channel      TEXT;
ALTER TABLE campaign_sends ADD COLUMN opened_at    TEXT;
ALTER TABLE campaign_sends ADD COLUMN clicked_at   TEXT;
ALTER TABLE campaign_sends ADD COLUMN converted_at TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : automation_configs
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 044 : automatisation palier fidélité
ALTER TABLE automation_configs ADD COLUMN loyalty_milestone_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN loyalty_milestone_visits  INTEGER NOT NULL DEFAULT 10;
ALTER TABLE automation_configs ADD COLUMN loyalty_milestone_subject TEXT    NOT NULL DEFAULT 'Félicitations — {visits} passages !';
ALTER TABLE automation_configs ADD COLUMN loyalty_milestone_message TEXT    NOT NULL DEFAULT 'Bonjour {firstName}, vous venez d''atteindre {visits} passages chez {shopName}. Merci pour votre fidélité !';

-- Supabase 044 : automatisation récompense débloquée
ALTER TABLE automation_configs ADD COLUMN reward_unlocked_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE automation_configs ADD COLUMN reward_unlocked_subject TEXT    NOT NULL DEFAULT 'Votre récompense vous attend !';
ALTER TABLE automation_configs ADD COLUMN reward_unlocked_message TEXT    NOT NULL DEFAULT 'Bonjour {firstName}, votre carte de fidélité chez {shopName} est complète. Votre récompense vous attend en boutique !';

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : appointments
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 046 : code parrainage utilisé + lien vers le pack débité
ALTER TABLE appointments ADD COLUMN referral_code TEXT;
ALTER TABLE appointments ADD COLUMN pack_id       TEXT REFERENCES customer_packs(id);

-- Supabase 047 : paiement en ligne Stripe
ALTER TABLE appointments ADD COLUMN modification_token         TEXT;
ALTER TABLE appointments ADD COLUMN stripe_checkout_session_id TEXT;
ALTER TABLE appointments ADD COLUMN payment_status             TEXT NOT NULL DEFAULT 'free';

-- Supabase 049 : notes de séance (produits utilisés, shampooings…)
ALTER TABLE appointments ADD COLUMN session_notes TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : pos_transactions
-- ════════════════════════════════════════════════════════════════════════════
-- Note : la table SQLite existante a un schéma partiel (montant REAL, raw TEXT).
-- On ajoute les colonnes POS manquantes issues de Supabase 056.

ALTER TABLE pos_transactions ADD COLUMN external_id    TEXT;   -- ID unique chez le provider (idempotence)
ALTER TABLE pos_transactions ADD COLUMN type           TEXT NOT NULL DEFAULT 'sale';   -- 'sale' | 'refund_full' | 'refund_partial' | 'void'
ALTER TABLE pos_transactions ADD COLUMN amount_cents   INTEGER;
ALTER TABLE pos_transactions ADD COLUMN currency       TEXT NOT NULL DEFAULT 'EUR';
ALTER TABLE pos_transactions ADD COLUMN items          TEXT;   -- JSON [{name, quantity, price_cents}]
ALTER TABLE pos_transactions ADD COLUMN payment_method TEXT;   -- 'card' | 'cash' | 'mixed'
ALTER TABLE pos_transactions ADD COLUMN matched_at     TEXT;
ALTER TABLE pos_transactions ADD COLUMN transacted_at  TEXT;
ALTER TABLE pos_transactions ADD COLUMN raw_payload    TEXT;   -- JSON payload brut provider

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : points_transactions
-- ════════════════════════════════════════════════════════════════════════════
-- Supabase 052 utilise 'type' (earn/redeem/adjust), 'points', 'label'
-- SQLite utilise 'delta', 'reason' — on ajoute les colonnes Supabase en alias.

ALTER TABLE points_transactions ADD COLUMN type   TEXT;   -- 'earn' | 'redeem' | 'adjust'
ALTER TABLE points_transactions ADD COLUMN points INTEGER;
ALTER TABLE points_transactions ADD COLUMN label  TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : customer_packs
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 046 : date de paiement + notes libres
ALTER TABLE customer_packs ADD COLUMN paid_at TEXT;
ALTER TABLE customer_packs ADD COLUMN notes   TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- TABLE : referral_codes
-- ════════════════════════════════════════════════════════════════════════════

-- Supabase 046 : date d'envoi du lien de parrainage
ALTER TABLE referral_codes ADD COLUMN sent_at TEXT;

-- ════════════════════════════════════════════════════════════════════════════
-- NOUVELLE TABLE : system_config (Supabase 009)
-- Paramètres globaux de l'infrastructure
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS system_config (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- Valeurs initiales
INSERT OR IGNORE INTO system_config (key, value) VALUES
  ('apple_cert_expires_at', '2026-01-01'),
  ('app_version',           '1.0.0'),
  ('resend_monthly_limit',  '3000');

-- ════════════════════════════════════════════════════════════════════════════
-- NOUVELLE TABLE : sms_logs (Supabase 050)
-- Logs d'envoi SMS par boutique pour le comptage mensuel
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS sms_logs (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id      TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id  TEXT REFERENCES customers(id) ON DELETE SET NULL,
  sent_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  message_type TEXT NOT NULL,   -- 'appointment_reminder' | 'marketing' | ...
  to_phone     TEXT NOT NULL,   -- E.164 (+33XXXXXXXXX)
  status       TEXT NOT NULL DEFAULT 'sent'   -- 'sent' | 'failed'
);

CREATE INDEX IF NOT EXISTS idx_sms_logs_shop ON sms_logs(shop_id, sent_at);

-- ════════════════════════════════════════════════════════════════════════════
-- NOUVELLE TABLE : product_category_rules (Supabase 059)
-- Mapping mots-clés POS → catégories boutique
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS product_category_rules (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  category   TEXT NOT NULL,     -- tag cible (ex: "Robe", "Haut", "Accessoire")
  keywords   TEXT NOT NULL,     -- JSON array de mots-clés (ex: ["robe","dress","jupe longue"])
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE(shop_id, category)
);

-- ════════════════════════════════════════════════════════════════════════════
-- NOUVELLE TABLE : referral_conversions (Supabase 046)
-- Conversions issues d'un parrainage (nouvelle réservation)
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS referral_conversions (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id          TEXT NOT NULL REFERENCES shops(id)          ON DELETE CASCADE,
  referral_code_id TEXT NOT NULL REFERENCES referral_codes(id) ON DELETE CASCADE,
  appointment_id   TEXT REFERENCES appointments(id),
  new_customer_id  TEXT REFERENCES customers(id),
  reward_sent_at   TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_referral_conversions_code ON referral_conversions(referral_code_id);

-- ════════════════════════════════════════════════════════════════════════════
-- NOUVELLE TABLE : subscription_plans (Supabase 047)
-- Plans d'abonnement définis par la gérante (ex: forfait mensuel)
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS subscription_plans (
  id              TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id         TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name            TEXT    NOT NULL,
  description     TEXT,
  price_cents     INTEGER NOT NULL,
  interval_weeks  INTEGER NOT NULL DEFAULT 6,
  stripe_price_id TEXT,
  active          INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_subscription_plans_shop ON subscription_plans(shop_id);

-- ════════════════════════════════════════════════════════════════════════════
-- NOUVELLE TABLE : customer_subscriptions (Supabase 047)
-- Abonnements Stripe des clients
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS customer_subscriptions (
  id                     TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id                TEXT NOT NULL REFERENCES shops(id)      ON DELETE CASCADE,
  customer_id            TEXT REFERENCES customers(id),
  plan_id                TEXT REFERENCES subscription_plans(id),
  stripe_subscription_id TEXT UNIQUE,
  stripe_customer_id     TEXT,
  status                 TEXT NOT NULL DEFAULT 'active',
  current_period_end     TEXT,
  sessions_remaining     INTEGER NOT NULL DEFAULT 0,
  last_rebook_email_at   TEXT,
  created_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_customer_subscriptions_shop ON customer_subscriptions(shop_id);
CREATE INDEX IF NOT EXISTS idx_customer_subscriptions_sub  ON customer_subscriptions(stripe_subscription_id);
