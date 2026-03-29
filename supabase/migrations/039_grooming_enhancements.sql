-- 039 — Grooming enhancements: products, session recap, endowed progress, referrals

-- ─── shop_products : ajouter photo + coat_types + produits liés ──────────────
ALTER TABLE shop_products
  ADD COLUMN IF NOT EXISTS photo_url            TEXT,
  ADD COLUMN IF NOT EXISTS coat_types           TEXT[]  DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS related_product_ids  UUID[]  DEFAULT '{}';

-- ─── appointments : session recap ────────────────────────────────────────────
ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS session_photo_url       TEXT,
  ADD COLUMN IF NOT EXISTS recommended_product_ids UUID[] DEFAULT '{}';

-- ─── shops : bonus progression dotée ─────────────────────────────────────────
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS endowed_progress_bonus INTEGER DEFAULT 0;

-- ─── shops : config parrainage ───────────────────────────────────────────────
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS referral_enabled        BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS referral_referrer_reward TEXT,
  ADD COLUMN IF NOT EXISTS referral_referee_reward  TEXT;

-- ─── automation_configs : post-séance + consommable ──────────────────────────
ALTER TABLE automation_configs
  ADD COLUMN IF NOT EXISTS post_session_enabled      BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS post_session_delay_hours  INTEGER DEFAULT 20,
  ADD COLUMN IF NOT EXISTS post_session_subject      TEXT    DEFAULT 'Le compte-rendu de {petName}',
  ADD COLUMN IF NOT EXISTS post_session_message      TEXT    DEFAULT 'Bonjour {firstName}, voici le compte-rendu de la séance de {petName} chez {shopName}.',
  ADD COLUMN IF NOT EXISTS consumable_enabled        BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS consumable_delay_days     INTEGER DEFAULT 45,
  ADD COLUMN IF NOT EXISTS consumable_subject        TEXT    DEFAULT 'Il est peut-être temps de racheter votre produit',
  ADD COLUMN IF NOT EXISTS consumable_message        TEXT    DEFAULT 'Bonjour {firstName}, le produit recommandé pour {petName} est peut-être bientôt épuisé.';

-- ─── referrals ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS referrals (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id                   UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  referrer_id               UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  referee_email             TEXT NOT NULL,
  referee_id                UUID REFERENCES customers(id) ON DELETE SET NULL,
  code                      TEXT NOT NULL UNIQUE DEFAULT upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  status                    TEXT NOT NULL DEFAULT 'pending', -- pending | completed | expired
  referrer_reward_issued_at TIMESTAMPTZ,
  referee_reward_issued_at  TIMESTAMPTZ,
  created_at                TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS referrals_shop_id_idx     ON referrals(shop_id);
CREATE INDEX IF NOT EXISTS referrals_referrer_id_idx ON referrals(referrer_id);
CREATE INDEX IF NOT EXISTS referrals_code_idx        ON referrals(code);
