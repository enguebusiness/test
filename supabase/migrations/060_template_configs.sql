-- Persiste les configurations personnalisées des templates de campagnes (couleur, logo, blocs, paliers)
ALTER TABLE shops ADD COLUMN IF NOT EXISTS template_configs JSONB DEFAULT '{}';
