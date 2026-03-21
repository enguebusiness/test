-- ============================================================
-- Migration 006 : Normalisation des noms + index de recherche
-- ============================================================
-- Règle : last_name → MAJUSCULES, first_name → Première lettre en majuscule
-- Exemple : "ozano" → "OZANO", "enguerrand" → "Enguerrand"
-- Objectif : cohérence de la table + recherche ultra-fluide à 10 000+ clientes
-- ============================================================

-- ─── Index GIN trigramme sur last_name ───────────────────────────────────────
-- Permet des ILIKE '%ozano%' en O(log n) au lieu de O(n) (sequential scan)
-- Complète l'index sur first_name et email créés en migration 003
CREATE INDEX IF NOT EXISTS customers_lastname_trgm_idx
  ON customers USING gin (last_name gin_trgm_ops);

-- Index composite pour les affichages ordonnés par nom (liste clients)
CREATE INDEX IF NOT EXISTS customers_shop_name_idx
  ON customers (shop_id, last_name, first_name);

-- ─── Fonction de normalisation ───────────────────────────────────────────────
-- last_name  : UPPER(TRIM(...))            → "OZANO"
-- first_name : INITCAP(TRIM(...))          → "Enguerrand"
-- INITCAP gère nativement les prénoms composés : "Marie-Claire" → "Marie-Claire"
CREATE OR REPLACE FUNCTION normalize_customer_names()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.last_name IS NOT NULL THEN
    NEW.last_name := UPPER(TRIM(NEW.last_name));
  END IF;
  IF NEW.first_name IS NOT NULL THEN
    NEW.first_name := INITCAP(TRIM(NEW.first_name));
  END IF;
  -- Email toujours en minuscules
  IF NEW.email IS NOT NULL THEN
    NEW.email := LOWER(TRIM(NEW.email));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_customer_name_normalize
  BEFORE INSERT OR UPDATE OF first_name, last_name, email
  ON customers
  FOR EACH ROW EXECUTE FUNCTION normalize_customer_names();

COMMENT ON FUNCTION normalize_customer_names() IS
  'Normalise : last_name → MAJUSCULES, first_name → Initcap, email → minuscules';

-- ─── Normalisation rétroactive des données existantes ────────────────────────
UPDATE customers
SET
  last_name  = CASE WHEN last_name  IS NOT NULL THEN UPPER(TRIM(last_name))   END,
  first_name = CASE WHEN first_name IS NOT NULL THEN INITCAP(TRIM(first_name)) END,
  email      = LOWER(TRIM(email));
