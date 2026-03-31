-- ─── 047 : Stripe + Abonnements + Modification RDV ───────────────────────────

-- Clés Stripe par boutique (les clés restent dans la DB, chiffrées côté infra)
ALTER TABLE shops ADD COLUMN IF NOT EXISTS stripe_publishable_key TEXT;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS stripe_secret_key      TEXT;

-- Token de modification des RDV (envoyé dans l'email de confirmation)
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS modification_token        UUID    DEFAULT gen_random_uuid();
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS stripe_checkout_session_id TEXT;
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS payment_status            TEXT    DEFAULT 'free';
-- payment_status : free | pending | paid

-- Prix par prestation par boutique
CREATE TABLE IF NOT EXISTS booking_prices (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  service         TEXT    NOT NULL,
  price_cents     INTEGER NOT NULL DEFAULT 0,
  require_payment BOOLEAN NOT NULL DEFAULT false,
  UNIQUE(shop_id, service)
);

-- Plans d'abonnement définis par la gérante
CREATE TABLE IF NOT EXISTS subscription_plans (
  id             UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id        UUID    NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name           TEXT    NOT NULL,
  description    TEXT,
  price_cents    INTEGER NOT NULL,
  interval_weeks INTEGER NOT NULL DEFAULT 6,  -- fréquence recommandée (ex: toutes les 6 semaines)
  stripe_price_id TEXT,                        -- créé dans le compte Stripe de la boutique
  active         BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ DEFAULT now()
);

-- Abonnements clients
CREATE TABLE IF NOT EXISTS customer_subscriptions (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id                UUID NOT NULL REFERENCES shops(id)         ON DELETE CASCADE,
  customer_id            UUID REFERENCES customers(id),
  plan_id                UUID REFERENCES subscription_plans(id),
  stripe_subscription_id TEXT UNIQUE,
  stripe_customer_id     TEXT,
  status                 TEXT NOT NULL DEFAULT 'active',
  -- active | cancelled | past_due | incomplete
  current_period_end     TIMESTAMPTZ,
  sessions_remaining     INTEGER NOT NULL DEFAULT 0,
  last_rebook_email_at   TIMESTAMPTZ,
  created_at             TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscription_plans_shop    ON subscription_plans(shop_id);
CREATE INDEX IF NOT EXISTS idx_customer_subscriptions_shop ON customer_subscriptions(shop_id);
CREATE INDEX IF NOT EXISTS idx_customer_subscriptions_sub  ON customer_subscriptions(stripe_subscription_id);
