-- Migration 035 : Vertical toilettage canin
-- Ajoute shop_type, fiches animaux et agenda (rendez-vous)

-- ─── Type de boutique ─────────────────────────────────────────────────────────
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS shop_type TEXT NOT NULL DEFAULT 'retail'
  CHECK (shop_type IN ('retail', 'grooming'));

-- ─── Fiches animaux ───────────────────────────────────────────────────────────
CREATE TABLE pets (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  breed       TEXT,
  coat_type   TEXT CHECK (coat_type IN ('court', 'long', 'frisé', 'fil_de_fer', 'autre')),
  notes       TEXT,
  birth_date  DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX pets_shop_customer_idx ON pets (shop_id, customer_id);

ALTER TABLE pets ENABLE ROW LEVEL SECURITY;
CREATE POLICY pets_shop_isolation ON pets
  USING (shop_id = (SELECT (auth.jwt()->'app_metadata'->>'shop_id')::uuid));

-- ─── Rendez-vous ──────────────────────────────────────────────────────────────
CREATE TABLE appointments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id     UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  pet_id      UUID REFERENCES pets(id) ON DELETE SET NULL,
  seller_id   UUID,
  starts_at   TIMESTAMPTZ NOT NULL,
  ends_at     TIMESTAMPTZ NOT NULL,
  service     TEXT,
  status      TEXT NOT NULL DEFAULT 'scheduled'
              CHECK (status IN ('scheduled', 'confirmed', 'done', 'cancelled', 'no_show')),
  notes       TEXT,
  visit_id    UUID REFERENCES visits(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX appointments_shop_date_idx ON appointments (shop_id, starts_at);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY appointments_shop_isolation ON appointments
  USING (shop_id = (SELECT (auth.jwt()->'app_metadata'->>'shop_id')::uuid));

-- ─── Lien visite → animal + besoins observés ─────────────────────────────────
ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS pet_id         UUID REFERENCES pets(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS observed_needs TEXT[];
