-- Migration 061 : Mode de fidélité par boutique
--
-- loyalty_mode : 'visits' (paliers par nombre de visites, comportement historique)
--                'points' (paliers par solde de points accumulés, nouveau système)
--
-- Ce choix change :
--   - l'affichage en caisse (jauge visites vs solde points + catalogue récompenses)
--   - les campagnes email (variables {visitCount} vs {pointsBalance})
--   - la logique de déclenchement des récompenses

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS loyalty_mode TEXT NOT NULL DEFAULT 'visits'
  CHECK (loyalty_mode IN ('visits', 'points'));

COMMENT ON COLUMN shops.loyalty_mode IS
  'visits = programme par paliers de visites (historique) | points = programme par accumulation de points (1€ = 1pt)';
