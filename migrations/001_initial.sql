-- ─── Migration 001 : schéma complet ──────────────────────────────────────────
-- Colonnes PII (email, first_name, last_name, phone, pets.name) stockées
-- chiffrées AES-256-GCM via lib/db/crypto.ts avant insertion.
-- Colonnes sensibles (access_token, totp_secret_enc) également chiffrées.

-- ─── Shops ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shops (
  id                         TEXT    PRIMARY KEY,
  slug                       TEXT    NOT NULL UNIQUE,
  name                       TEXT    NOT NULL,
  admin_email                TEXT    NOT NULL,        -- chiffré
  loyalty_mode               TEXT    NOT NULL DEFAULT 'visits',
  shop_type                  TEXT    NOT NULL DEFAULT 'retail',
  active                     INTEGER NOT NULL DEFAULT 1,
  setup_paid                 INTEGER NOT NULL DEFAULT 0,
  plan_price_cents           INTEGER NOT NULL DEFAULT 0,
  plan_start_at              TEXT,
  visit_reward_threshold     INTEGER NOT NULL DEFAULT 10,
  visit_cooldown_hours       INTEGER NOT NULL DEFAULT 0,
  endowed_progress_bonus     INTEGER NOT NULL DEFAULT 0,
  referral_enabled           INTEGER NOT NULL DEFAULT 0,
  referral_referrer_reward   TEXT,
  referral_referee_reward    TEXT,
  -- Wallet / Email branding
  wallet_bg_color            TEXT,
  wallet_fg_color            TEXT,
  wallet_label_color         TEXT,
  wallet_logo_url            TEXT,
  wallet_strip_url           TEXT,
  wallet_logo_text           TEXT,
  wallet_tagline             TEXT,
  wallet_program_name        TEXT,
  email_header_bg_color      TEXT,
  email_header_logo_url      TEXT,
  -- POS
  pos_mapping_rules          TEXT,                   -- JSON
  -- SMS
  sms_settings               TEXT,                   -- JSON
  -- Stripe
  stripe_publishable_key     TEXT,
  stripe_secret_key          TEXT,                   -- chiffré
  -- Divers
  theme                      TEXT,                   -- JSON
  custom_segments            TEXT,                   -- JSON
  notes                      TEXT,
  lat                        REAL,
  lng                        REAL,
  admin_user_id              TEXT,
  optin_secret               TEXT,
  created_at                 TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Customers ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id                    TEXT    PRIMARY KEY,
  shop_id               TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  email                 TEXT,                  -- chiffré
  first_name            TEXT,                  -- chiffré
  last_name             TEXT,                  -- chiffré
  phone                 TEXT,                  -- chiffré
  visit_count           INTEGER NOT NULL DEFAULT 0,
  points_balance        INTEGER NOT NULL DEFAULT 0,
  opted_in              INTEGER NOT NULL DEFAULT 0,
  opted_in_at           TEXT,
  marketing_accepted    INTEGER NOT NULL DEFAULT 0,
  unsubscribed_at       TEXT,
  apple_push_token      TEXT,
  google_wallet_object_id TEXT,
  birth_month_day       TEXT,
  wake_up_sent_at       TEXT,
  reengagement_sent_at  TEXT,
  birthday_sent_year    INTEGER,
  last_visit_at         TEXT,
  created_at            TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_customers_shop      ON customers(shop_id);
CREATE INDEX IF NOT EXISTS idx_customers_last_visit ON customers(shop_id, last_visit_at);
CREATE INDEX IF NOT EXISTS idx_customers_opted_in  ON customers(shop_id, opted_in);

-- ─── Visits ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visits (
  id              TEXT  PRIMARY KEY,
  shop_id         TEXT  NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id     TEXT  NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  tags            TEXT,                  -- JSON array
  visit_count     INTEGER NOT NULL DEFAULT 0,
  amount          REAL,
  pos_tx_id       TEXT,
  added_by        TEXT,
  store_location  TEXT,
  spend_range     TEXT,
  pet_id          TEXT,
  observed_needs  TEXT,                  -- JSON array
  grooming_notes  TEXT,
  coat_condition  TEXT,
  created_at      TEXT  NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_visits_customer ON visits(customer_id);
CREATE INDEX IF NOT EXISTS idx_visits_shop     ON visits(shop_id, created_at);

-- Trigger : met à jour visit_count sur customers et visits
CREATE TRIGGER IF NOT EXISTS trg_visit_insert
AFTER INSERT ON visits
BEGIN
  UPDATE customers
    SET visit_count   = visit_count + 1,
        last_visit_at = NEW.created_at
    WHERE id = NEW.customer_id;
  UPDATE visits
    SET visit_count = (SELECT visit_count FROM customers WHERE id = NEW.customer_id)
    WHERE id = NEW.id;
END;

-- ─── Vouchers ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vouchers (
  id             TEXT  PRIMARY KEY,
  shop_id        TEXT  NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id    TEXT  NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  visit_id       TEXT  REFERENCES visits(id) ON DELETE SET NULL,
  reward_rule_id TEXT,
  code           TEXT  UNIQUE,
  discount_pct   INTEGER NOT NULL DEFAULT 0,
  reward_label   TEXT,
  source         TEXT  NOT NULL DEFAULT 'auto',
  issued_at      TEXT  NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  redeemed_at    TEXT,
  expires_at     TEXT,
  created_at     TEXT  NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_vouchers_customer ON vouchers(customer_id);

-- ─── Loyalty rewards ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS loyalty_rewards (
  id          TEXT    PRIMARY KEY,
  shop_id     TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  points_cost INTEGER NOT NULL,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Reward rules ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reward_rules (
  id                        TEXT    PRIMARY KEY,
  shop_id                   TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name                      TEXT    NOT NULL DEFAULT 'Règle standard',
  is_default                INTEGER NOT NULL DEFAULT 0,
  priority                  INTEGER NOT NULL DEFAULT 0,
  segment_type              TEXT    NOT NULL DEFAULT 'all',
  segment_threshold         INTEGER,
  visit_threshold           INTEGER NOT NULL DEFAULT 10,
  reward_type               TEXT    NOT NULL DEFAULT 'voucher_pct',
  reward_pct                INTEGER,
  reward_amount_euros       REAL,
  reward_min_purchase_euros REAL,
  reward_label              TEXT,
  active                    INTEGER NOT NULL DEFAULT 1,
  config                    TEXT,   -- JSON (legacy / extensions)
  created_at                TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at                TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_reward_rules_shop ON reward_rules(shop_id, active);

-- ─── Reward rules history ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reward_rules_history (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  rule_id    TEXT REFERENCES reward_rules(id) ON DELETE SET NULL,
  shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  action     TEXT NOT NULL,
  snapshot   TEXT NOT NULL  -- JSON
);

-- ─── Campaigns ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id            TEXT    PRIMARY KEY,
  shop_id       TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name          TEXT    NOT NULL,
  type          TEXT    NOT NULL DEFAULT 'ponctuelle',
  objective     TEXT    NOT NULL DEFAULT 'fideliser',
  status        TEXT    NOT NULL DEFAULT 'draft',
  offer         TEXT,   -- JSON
  channels      TEXT,   -- JSON array
  segment_type  TEXT    NOT NULL DEFAULT 'tous',
  segment_rules TEXT,   -- JSON
  timing        TEXT,   -- JSON
  sent_at       TEXT,
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_campaigns_shop ON campaigns(shop_id, created_at);

-- ─── Campaign sends ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaign_sends (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  resend_id   TEXT,
  sent_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_campaign_sends_shop     ON campaign_sends(shop_id);
CREATE INDEX IF NOT EXISTS idx_campaign_sends_customer ON campaign_sends(customer_id);

-- ─── Push subscriptions ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  endpoint    TEXT NOT NULL,
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE(customer_id, endpoint)
);

-- ─── Audit logs ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id       TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id       TEXT,
  user_role     TEXT,
  action        TEXT NOT NULL,
  resource_type TEXT,
  resource_id   TEXT,
  metadata      TEXT,  -- JSON
  ip            TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_shop ON audit_logs(shop_id, created_at);

-- ─── Deletion requests (RGPD) ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS deletion_requests (
  id                 TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id            TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id        TEXT REFERENCES customers(id) ON DELETE SET NULL,
  customer_email     TEXT,
  customer_name      TEXT,
  requested_by       TEXT,
  requested_by_name  TEXT,
  reason             TEXT,
  status             TEXT NOT NULL DEFAULT 'pending',
  reviewed_at        TEXT,
  reviewed_by        TEXT,
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── POS connections ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pos_connections (
  id           TEXT    PRIMARY KEY,
  shop_id      TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  provider     TEXT    NOT NULL,
  access_token TEXT,   -- chiffré
  refresh_token TEXT,  -- chiffré
  merchant_id  TEXT,
  active       INTEGER NOT NULL DEFAULT 1,
  config       TEXT,   -- JSON (extra OAuth data)
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── POS transactions ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pos_transactions (
  id                TEXT PRIMARY KEY,
  shop_id           TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  pos_connection_id TEXT REFERENCES pos_connections(id) ON DELETE CASCADE,
  customer_id       TEXT REFERENCES customers(id) ON DELETE SET NULL,
  visit_id          TEXT REFERENCES visits(id) ON DELETE SET NULL,
  original_tx_id    TEXT,
  amount            REAL,
  status            TEXT,
  raw               TEXT,   -- JSON
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_pos_tx_shop   ON pos_transactions(shop_id, status);
CREATE INDEX IF NOT EXISTS idx_pos_tx_customer ON pos_transactions(customer_id);

-- ─── Sellers ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sellers (
  id         TEXT    PRIMARY KEY,
  shop_id    TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL,
  location   TEXT,
  pin        TEXT,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Shop products ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shop_products (
  id                  TEXT    PRIMARY KEY,
  shop_id             TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name                TEXT    NOT NULL,
  description         TEXT,
  category            TEXT,
  price               REAL,
  price_cents         INTEGER,
  trigger_needs       TEXT,   -- JSON array
  photo_url           TEXT,
  coat_types          TEXT,   -- JSON array
  related_product_ids TEXT,   -- JSON array
  active              INTEGER NOT NULL DEFAULT 1,
  created_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at          TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Feature flags ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS feature_flags (
  id          TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  flag_name   TEXT    NOT NULL,
  enabled     INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE(shop_id, flag_name)
);

-- ─── Registration tokens ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS registration_tokens (
  id         TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id    TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  token      TEXT    NOT NULL UNIQUE,
  role       TEXT    NOT NULL DEFAULT 'seller',
  email      TEXT,
  used_at    TEXT,
  expires_at TEXT,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Points transactions ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS points_transactions (
  id             TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id        TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id    TEXT    NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  appointment_id TEXT,
  delta          INTEGER NOT NULL,
  reason         TEXT,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Automation configs ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS automation_configs (
  shop_id                  TEXT    PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  reengagement_enabled     INTEGER NOT NULL DEFAULT 0,
  reengagement_days        INTEGER NOT NULL DEFAULT 60,
  reengagement_channel     TEXT    NOT NULL DEFAULT 'email',
  reengagement_subject     TEXT    NOT NULL DEFAULT 'Vous nous manquez !',
  reengagement_message     TEXT    NOT NULL DEFAULT 'Cela fait un moment que nous ne vous avons pas vu(e).',
  birthday_enabled         INTEGER NOT NULL DEFAULT 0,
  birthday_channel         TEXT    NOT NULL DEFAULT 'email',
  birthday_subject         TEXT    NOT NULL DEFAULT 'Joyeux anniversaire !',
  birthday_message         TEXT    NOT NULL DEFAULT 'Nous vous souhaitons un merveilleux anniversaire.',
  updated_at               TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Scan sessions ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scan_sessions (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id       TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE,
  customer_id   TEXT REFERENCES customers(id) ON DELETE SET NULL,
  status        TEXT NOT NULL DEFAULT 'pending',
  expires_at    TEXT,
  claimed_at    TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Referral codes ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS referral_codes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  code        TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS referrals (
  id                      TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id                 TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  referrer_id             TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  referee_email           TEXT,
  referee_id              TEXT REFERENCES customers(id) ON DELETE SET NULL,
  code                    TEXT,
  status                  TEXT NOT NULL DEFAULT 'pending',
  referrer_reward_issued_at TEXT,
  referee_reward_issued_at  TEXT,
  created_at              TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Custom promo requests ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS custom_promo_requests (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id          TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id      TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  requested_by     TEXT NOT NULL,
  note             TEXT,
  status           TEXT NOT NULL DEFAULT 'pending',
  reward_type      TEXT,
  discount_pct     INTEGER,
  reward_label     TEXT,
  trigger_type     TEXT NOT NULL DEFAULT 'immediate',
  trigger_at_visit INTEGER,
  reviewed_at      TEXT,
  reviewed_by      TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_custom_promo_shop ON custom_promo_requests(shop_id, status);

-- ─── Wheel campaigns ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wheel_campaigns (
  id         TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id    TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  title      TEXT    NOT NULL DEFAULT 'Roue de la chance',
  prizes     TEXT    NOT NULL DEFAULT '[]', -- JSON
  status     TEXT    NOT NULL DEFAULT 'draft',
  sent_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

CREATE TABLE IF NOT EXISTS wheel_spins (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  campaign_id      TEXT NOT NULL REFERENCES wheel_campaigns(id) ON DELETE CASCADE,
  customer_id      TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  shop_id          TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  token            TEXT UNIQUE DEFAULT (lower(hex(randomblob(16)))),
  prize_index      INTEGER,
  prize_label      TEXT,
  prize_description TEXT,
  spun_at          TEXT,
  redeemed_at      TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Pets ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pets (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,           -- chiffré (PII)
  breed       TEXT,
  coat_type   TEXT,
  notes       TEXT,
  birth_date  TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_pets_customer ON pets(customer_id);

-- ─── Appointments ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id                          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id                     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id                 TEXT REFERENCES customers(id) ON DELETE SET NULL,
  pet_id                      TEXT REFERENCES pets(id) ON DELETE SET NULL,
  seller_id                   TEXT REFERENCES sellers(id) ON DELETE SET NULL,
  starts_at                   TEXT NOT NULL,
  ends_at                     TEXT NOT NULL,
  service                     TEXT,
  status                      TEXT NOT NULL DEFAULT 'scheduled',
  notes                       TEXT,
  visit_id                    TEXT REFERENCES visits(id) ON DELETE SET NULL,
  added_by                    TEXT,
  session_photo_url           TEXT,
  recommended_product_ids     TEXT, -- JSON array
  completed_at                TEXT,
  post_session_email_sent_at  TEXT,
  consumable_email_sent_at    TEXT,
  created_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_appointments_shop ON appointments(shop_id, starts_at);

-- ─── Customer packs ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customer_packs (
  id               TEXT    PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id          TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id      TEXT    NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name             TEXT    NOT NULL DEFAULT 'Pack séances',
  sessions_total   INTEGER NOT NULL DEFAULT 10,
  sessions_used    INTEGER NOT NULL DEFAULT 0,
  price_cents      INTEGER,
  status           TEXT    NOT NULL DEFAULT 'active',
  expires_at       TEXT,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);

-- ─── Rate limit buckets (in-memory preferred, table de secours) ───────────────
CREATE TABLE IF NOT EXISTS rate_limit_buckets (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  key        TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_rate_limit_key ON rate_limit_buckets(key, created_at);
