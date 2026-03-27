-- Migration 033 : Sessions de scan QR tablette
-- Quand la vendeuse affiche un QR sur la tablette, le client scanne avec son téléphone
-- et son compte s'affiche automatiquement (via localStorage ou email de secours).

CREATE TABLE scan_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  customer_id   UUID REFERENCES customers(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT now() + interval '10 minutes',
  claimed_at    TIMESTAMPTZ
);

CREATE INDEX scan_sessions_token_idx ON scan_sessions (session_token);
CREATE INDEX scan_sessions_shop_idx  ON scan_sessions (shop_id, created_at DESC);
