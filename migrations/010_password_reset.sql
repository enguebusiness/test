-- 010 — Tokens de réinitialisation de mot de passe
-- Token brut exposé dans l'URL, seul le hash SHA-256 est stocké.
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         TEXT PRIMARY KEY,
  shop_id    TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at    TEXT
);
