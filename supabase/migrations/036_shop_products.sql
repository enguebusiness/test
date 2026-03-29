-- Migration 036 : Catalogue produits boutique (toilettage + retail)

CREATE TABLE shop_products (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id       UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  description   TEXT,
  price_cents   INT,
  trigger_needs TEXT[],   -- besoins observés qui déclenchent la suggestion
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX shop_products_shop_idx ON shop_products (shop_id, active);

ALTER TABLE shop_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY shop_products_isolation ON shop_products
  USING (shop_id = (SELECT (auth.jwt()->'app_metadata'->>'shop_id')::uuid));
