-- Table de sessions pour la révocation côté serveur
CREATE TABLE IF NOT EXISTS sessions (
  jti        TEXT    PRIMARY KEY,          -- identifiant unique du token
  shop_id    TEXT    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id    TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  expires_at TEXT    NOT NULL,
  revoked_at TEXT                          -- NULL = actif, non-NULL = révoqué
);

CREATE INDEX IF NOT EXISTS idx_sessions_shop_user ON sessions(shop_id, user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires   ON sessions(expires_at);
