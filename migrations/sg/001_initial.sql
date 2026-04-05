-- ─── Superadmin DB — schéma initial ─────────────────────────────────────────

-- Compte superadmin (toi)
CREATE TABLE IF NOT EXISTS superadmin_users (
  id             TEXT PRIMARY KEY,
  email          TEXT NOT NULL,       -- chiffré
  password_hash  TEXT NOT NULL,       -- PBKDF2-SHA256
  totp_secret_enc TEXT NOT NULL,      -- TOTP obligatoire, chiffré
  totp_enabled   INTEGER NOT NULL DEFAULT 1,
  last_login_at  TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Appareils de confiance (ton MacBook et ses successeurs)
CREATE TABLE IF NOT EXISTS trusted_devices (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES superadmin_users(id) ON DELETE CASCADE,
  token_hash   TEXT NOT NULL UNIQUE,  -- SHA-256 du cookie sg_device
  device_name  TEXT,                  -- ex: "MacBook Pro Enguerrand"
  last_seen_at TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Codes de secours usage unique (si changement d'ordi)
CREATE TABLE IF NOT EXISTS recovery_codes (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES superadmin_users(id) ON DELETE CASCADE,
  code_hash  TEXT NOT NULL UNIQUE,  -- SHA-256 du code affiché
  used_at    TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Registre de toutes les boutiques (remplace la table shops de Supabase)
CREATE TABLE IF NOT EXISTS shops_registry (
  id                    TEXT PRIMARY KEY,
  slug                  TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  admin_email           TEXT,
  db_path               TEXT NOT NULL,
  active                INTEGER NOT NULL DEFAULT 1,
  shop_type             TEXT NOT NULL DEFAULT 'retail',
  setup_paid            INTEGER NOT NULL DEFAULT 0,
  plan_price_cents      INTEGER NOT NULL DEFAULT 8900,
  plan_start_at         TEXT,
  notes                 TEXT,
  wallet_bg_color       TEXT,
  wallet_fg_color       TEXT,
  wallet_label_color    TEXT,
  wallet_logo_url       TEXT,
  wallet_strip_url      TEXT,
  wallet_logo_text      TEXT,
  wallet_tagline        TEXT,
  wallet_program_name   TEXT,
  email_header_bg_color TEXT,
  email_header_logo_url TEXT,
  custom_segments       TEXT,   -- JSON
  loyalty_mode          TEXT NOT NULL DEFAULT 'visits',
  theme                 TEXT,   -- JSON
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Audit toutes les actions superadmin
CREATE TABLE IF NOT EXISTS audit_sg (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id     TEXT,
  action      TEXT NOT NULL,
  resource    TEXT,
  metadata    TEXT,   -- JSON
  ip          TEXT,
  device_name TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
