-- ─── Migration 001 : schéma initial ─────────────────────────────────────────
-- Colonnes PII (email, first_name, last_name, phone, pets.name) stockées
-- chiffrées AES-256-GCM via lib/db/crypto.ts avant insertion.

-- Shops (un seul enregistrement par DB, mais gardé pour cohérence)
CREATE TABLE IF NOT EXISTS shops (
  id               TEXT PRIMARY KEY,
  slug             TEXT NOT NULL UNIQUE,
  name             TEXT NOT NULL,
  admin_email      TEXT NOT NULL,         -- chiffré
  loyalty_mode     TEXT NOT NULL DEFAULT 'visits',
  theme            TEXT,                  -- JSON
  custom_segments  TEXT,                  -- JSON
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Customers
CREATE TABLE IF NOT EXISTS customers (
  id               TEXT PRIMARY KEY,
  shop_id          TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  email            TEXT,                  -- chiffré
  first_name       TEXT,                  -- chiffré
  last_name        TEXT,                  -- chiffré
  phone            TEXT,                  -- chiffré
  visit_count      INTEGER NOT NULL DEFAULT 0,
  points_balance   INTEGER NOT NULL DEFAULT 0,
  opted_in         INTEGER NOT NULL DEFAULT 0,
  unsubscribed_at  TEXT,
  apple_push_token TEXT,
  google_wallet_object_id TEXT,
  birth_month_day  TEXT,
  last_visit_at    TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_customers_shop ON customers(shop_id);
CREATE INDEX IF NOT EXISTS idx_customers_last_visit ON customers(shop_id, last_visit_at);

-- Visits
CREATE TABLE IF NOT EXISTS visits (
  id          TEXT PRIMARY KEY,
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  tags        TEXT,   -- JSON array
  amount      REAL,
  pos_tx_id   TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_visits_customer ON visits(customer_id);

-- Vouchers
CREATE TABLE IF NOT EXISTS vouchers (
  id             TEXT PRIMARY KEY,
  shop_id        TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id    TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  visit_id       TEXT REFERENCES visits(id) ON DELETE CASCADE,
  reward_rule_id TEXT,
  code           TEXT,
  redeemed_at    TEXT,
  expires_at     TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Loyalty rewards
CREATE TABLE IF NOT EXISTS loyalty_rewards (
  id          TEXT PRIMARY KEY,
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  points_cost INTEGER NOT NULL,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Campaigns
CREATE TABLE IF NOT EXISTS campaigns (
  id           TEXT PRIMARY KEY,
  shop_id      TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  offer        TEXT,  -- JSON
  channels     TEXT,  -- JSON
  segment_type TEXT,
  segment_rules TEXT, -- JSON
  sent_at      TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Campaign sends
CREATE TABLE IF NOT EXISTS campaign_sends (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES customers(id) ON DELETE CASCADE,
  resend_id   TEXT,
  sent_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Push subscriptions
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  endpoint    TEXT NOT NULL,
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  UNIQUE(customer_id, endpoint)
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id            TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id       TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id       TEXT,
  action        TEXT NOT NULL,
  resource_type TEXT,
  resource_id   TEXT,
  metadata      TEXT,  -- JSON
  ip            TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Deletion requests (RGPD)
CREATE TABLE IF NOT EXISTS deletion_requests (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
  reason      TEXT,
  status      TEXT NOT NULL DEFAULT 'pending',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- POS connections
CREATE TABLE IF NOT EXISTS pos_connections (
  id           TEXT PRIMARY KEY,
  shop_id      TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  provider     TEXT NOT NULL,
  access_token TEXT,  -- chiffré
  merchant_id  TEXT,
  active       INTEGER NOT NULL DEFAULT 1,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- POS transactions
CREATE TABLE IF NOT EXISTS pos_transactions (
  id                TEXT PRIMARY KEY,
  shop_id           TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  pos_connection_id TEXT REFERENCES pos_connections(id) ON DELETE CASCADE,
  customer_id       TEXT REFERENCES customers(id) ON DELETE SET NULL,
  visit_id          TEXT REFERENCES visits(id) ON DELETE SET NULL,
  original_tx_id    TEXT REFERENCES pos_transactions(id) ON DELETE SET NULL,
  amount            REAL,
  status            TEXT,
  raw               TEXT,  -- JSON
  created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Sellers
CREATE TABLE IF NOT EXISTS sellers (
  id         TEXT PRIMARY KEY,
  shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  pin        TEXT,
  active     INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Shop products
CREATE TABLE IF NOT EXISTS shop_products (
  id         TEXT PRIMARY KEY,
  shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  category   TEXT,
  price      REAL,
  active     INTEGER NOT NULL DEFAULT 1
);

-- Feature flags
CREATE TABLE IF NOT EXISTS feature_flags (
  id      TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  flag    TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  UNIQUE(shop_id, flag)
);

-- Registration tokens
CREATE TABLE IF NOT EXISTS registration_tokens (
  id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  used_at    TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Points transactions
CREATE TABLE IF NOT EXISTS points_transactions (
  id             TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id        TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id    TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  appointment_id TEXT,
  delta          INTEGER NOT NULL,
  reason         TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Reward rules
CREATE TABLE IF NOT EXISTS reward_rules (
  id         TEXT PRIMARY KEY,
  shop_id    TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  type       TEXT NOT NULL,
  config     TEXT,  -- JSON
  active     INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Automation configs
CREATE TABLE IF NOT EXISTS automation_configs (
  id        TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id   TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  trigger   TEXT NOT NULL,
  config    TEXT,  -- JSON
  active    INTEGER NOT NULL DEFAULT 1,
  UNIQUE(shop_id, trigger)
);

-- Scan sessions
CREATE TABLE IF NOT EXISTS scan_sessions (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
  token       TEXT UNIQUE,
  status      TEXT NOT NULL DEFAULT 'pending',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Referrals
CREATE TABLE IF NOT EXISTS referral_codes (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  code        TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS referrals (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  referrer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  referee_id  TEXT REFERENCES customers(id) ON DELETE SET NULL,
  status      TEXT NOT NULL DEFAULT 'pending',
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
