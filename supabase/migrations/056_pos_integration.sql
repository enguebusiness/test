-- 056: Intégration caisse (POS) — SumUp, Zettle, DISH, CSV
-- Permet de récupérer les transactions de la caisse et de les attribuer à un client fidélité.

-- ── 1. Connexions POS par boutique ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pos_connections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,  -- 'sumup', 'zettle', 'dish', 'csv'
  merchant_id     TEXT,           -- ID du marchand chez le provider
  access_token    TEXT,           -- OAuth token (chiffré en prod via pgcrypto si nécessaire)
  refresh_token   TEXT,
  token_expires_at TIMESTAMPTZ,
  last_synced_at  TIMESTAMPTZ,
  active          BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, provider)
);

-- ── 2. Transactions POS brutes ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pos_transactions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  pos_connection_id UUID NOT NULL REFERENCES pos_connections(id) ON DELETE CASCADE,
  external_id     TEXT NOT NULL,  -- ID unique chez le provider (idempotence)
  type            TEXT NOT NULL DEFAULT 'sale',  -- 'sale', 'refund_full', 'refund_partial', 'void'
  status          TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'matched', 'ignored', 'auto_processed'
  amount_cents    INT NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'EUR',
  items           JSONB DEFAULT '[]',  -- [{name, quantity, price_cents}]
  payment_method  TEXT,          -- 'card', 'cash', 'mixed'
  original_tx_id  UUID REFERENCES pos_transactions(id),  -- pour les refunds → pointe vers la vente originale
  customer_id     UUID REFERENCES customers(id),  -- attribué par la vendeuse (nullable tant que non matché)
  visit_id        UUID REFERENCES visits(id),     -- visite créée après attribution
  matched_at      TIMESTAMPTZ,
  transacted_at   TIMESTAMPTZ NOT NULL,  -- date/heure de la transaction sur la caisse
  raw_payload     JSONB,                 -- payload brut du provider pour debug
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shop_id, external_id)          -- empêche les doublons même si le cron re-poll
);

-- Index pour le polling (trouver les transactions non matchées)
CREATE INDEX IF NOT EXISTS idx_pos_tx_pending ON pos_transactions (shop_id, status) WHERE status = 'pending';

-- Index pour retrouver les refunds liés à une transaction originale
CREATE INDEX IF NOT EXISTS idx_pos_tx_original ON pos_transactions (original_tx_id) WHERE original_tx_id IS NOT NULL;

-- ── 3. Enrichir visits avec montant exact + produits POS ──────────────────────
ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS amount_cents INT,
  ADD COLUMN IF NOT EXISTS items JSONB,
  ADD COLUMN IF NOT EXISTS pos_tx_id UUID REFERENCES pos_transactions(id);

-- ── 4. Sessions ouvertes (vendeuse sélectionne un client → en attente de paiement)
-- Stocké en mémoire côté client (pas besoin de table — trop éphémère).
-- Le matching se fait par confirmation manuelle, pas par heuristique temporelle.
