-- ─── Migration 002 : authentification admin avec 2FA ─────────────────────────
-- email chiffré avec shopKey, password haché Argon2id, TOTP secret chiffré.

CREATE TABLE IF NOT EXISTS admin_users (
  id               TEXT PRIMARY KEY,
  shop_id          TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  email            TEXT NOT NULL,          -- chiffré AES-256-GCM
  password_hash    TEXT NOT NULL,          -- Argon2id ou PBKDF2
  totp_secret_enc  TEXT,                   -- secret base32 chiffré, NULL si 2FA désactivé
  totp_enabled     INTEGER NOT NULL DEFAULT 0,
  last_login_at    TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_admin_users_shop ON admin_users(shop_id);
