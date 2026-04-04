-- Migration 063 : mise à niveau du schéma campaigns (004 → 057)
-- La table a été créée en 004 avec title/message/channel.
-- 057 a été un no-op (IF NOT EXISTS). On aligne ici.

-- Renommer les colonnes existantes
ALTER TABLE campaigns
  RENAME COLUMN title TO name;

ALTER TABLE campaigns
  RENAME COLUMN channel TO channel_legacy;   -- on garde les données, on ajoute channels[] ensuite

-- Ajouter les colonnes du schéma 057 manquantes
ALTER TABLE campaigns
  ADD COLUMN IF NOT EXISTS type          TEXT    NOT NULL DEFAULT 'ponctuelle',
  ADD COLUMN IF NOT EXISTS objective     TEXT    NOT NULL DEFAULT 'promouvoir',
  ADD COLUMN IF NOT EXISTS segment_type  TEXT,
  ADD COLUMN IF NOT EXISTS segment_rules JSONB,
  ADD COLUMN IF NOT EXISTS offer         JSONB   NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS channels      TEXT[]  NOT NULL DEFAULT '{email}',
  ADD COLUMN IF NOT EXISTS timing        JSONB   NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS stats         JSONB   NOT NULL DEFAULT '{"sent":0,"opened":0,"clicked":0,"redeemed":0,"revenue_cents":0}',
  ADD COLUMN IF NOT EXISTS template_id   UUID,
  ADD COLUMN IF NOT EXISTS updated_at    TIMESTAMPTZ NOT NULL DEFAULT now();

-- Migrer les données legacy (target_tags → segment_type / segment_rules)
UPDATE campaigns
SET
  channels      = ARRAY[channel_legacy],
  segment_type  = CASE WHEN target_tags IS NULL THEN 'tous' ELSE 'custom' END,
  segment_rules = CASE
    WHEN target_tags IS NOT NULL
    THEN jsonb_build_object('conditions',
      (SELECT jsonb_agg(jsonb_build_object('type','tag','value',t))
       FROM unnest(target_tags) AS t),
      'operator', 'or')
    ELSE NULL
  END,
  offer = CASE
    WHEN message IS NOT NULL AND message != ''
    THEN jsonb_build_object('mode','text','body', message)
    ELSE '{}'::jsonb
  END
WHERE channels = '{email}';   -- seulement les lignes pas encore migrées

-- Recharge le schema cache PostgREST
NOTIFY pgrst, 'reload schema';
