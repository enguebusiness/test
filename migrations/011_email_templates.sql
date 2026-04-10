-- ── Bibliothèque de modèles email (Maily) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_templates (
  id           TEXT PRIMARY KEY,
  shop_id      TEXT NOT NULL,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'custom',
  subject      TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL DEFAULT '{}',
  is_global    INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_email_templates_shop ON email_templates(shop_id);
