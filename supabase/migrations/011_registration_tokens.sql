-- ============================================================
-- Migration 011 : Tokens d'inscription à usage unique
-- ============================================================
-- Permet de générer des liens d'inscription sécurisés pour :
--   - les gérantes (admin) lors de la création d'une boutique
--   - les vendeuses (seller) depuis le dashboard gérante

CREATE TABLE IF NOT EXISTS registration_tokens (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  token       TEXT        UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  shop_id     UUID        NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  role        TEXT        NOT NULL CHECK (role IN ('admin', 'seller')),
  email       TEXT,       -- email pré-rempli (optionnel, modifiable par l'utilisateur)
  used_at     TIMESTAMPTZ,
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pour la validation rapide du token (seuls les non-utilisés sont cherchés)
CREATE INDEX IF NOT EXISTS registration_tokens_lookup_idx
  ON registration_tokens (token)
  WHERE used_at IS NULL;

-- Pas de RLS : accès uniquement via service_role (API routes)
-- Le token lui-même est le mécanisme d'authentification
