-- 051 — Notes libres sur la fiche client (champ texte libre pour la gérant(e))
ALTER TABLE customers ADD COLUMN IF NOT EXISTS notes TEXT;
