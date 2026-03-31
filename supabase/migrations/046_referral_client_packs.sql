-- ─── 046 : Parrainage client + Packs séances ──────────────────────────────────

-- Codes de parrainage client→client (un code par client par boutique)
CREATE TABLE IF NOT EXISTS referral_codes (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID        NOT NULL REFERENCES shops(id)     ON DELETE CASCADE,
  customer_id UUID        NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  code        VARCHAR(20) NOT NULL UNIQUE,
  sent_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE(shop_id, customer_id)
);

-- Conversions : une ligne par nouvelle réservation issue d'un parrainage
CREATE TABLE IF NOT EXISTS referral_conversions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id          UUID NOT NULL REFERENCES shops(id)           ON DELETE CASCADE,
  referral_code_id UUID NOT NULL REFERENCES referral_codes(id)  ON DELETE CASCADE,
  appointment_id   UUID REFERENCES appointments(id),
  new_customer_id  UUID REFERENCES customers(id),
  reward_sent_at   TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT now()
);

-- Stocker le code de parrainage utilisé lors d'une réservation en ligne
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS referral_code VARCHAR(20);

-- Packs séances prépayés (5 ou 10 séances)
CREATE TABLE IF NOT EXISTS customer_packs (
  id             UUID     PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID     NOT NULL REFERENCES shops(id)     ON DELETE CASCADE,
  customer_id    UUID     NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  sessions_total SMALLINT NOT NULL,
  sessions_used  SMALLINT NOT NULL DEFAULT 0,
  price_cents    INTEGER  NOT NULL DEFAULT 0,
  paid_at        TIMESTAMPTZ,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT now()
);

-- Lier un rendez-vous au pack qui a été débité
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS pack_id UUID REFERENCES customer_packs(id);

-- Index pour les lookups fréquents
CREATE INDEX IF NOT EXISTS idx_referral_codes_shop     ON referral_codes(shop_id);
CREATE INDEX IF NOT EXISTS idx_referral_codes_customer ON referral_codes(customer_id);
CREATE INDEX IF NOT EXISTS idx_referral_conversions_code ON referral_conversions(referral_code_id);
CREATE INDEX IF NOT EXISTS idx_customer_packs_customer ON customer_packs(customer_id, shop_id);
