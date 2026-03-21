-- ============================================================
-- Migration 005 : visit_count dénormalisé sur customers
-- ============================================================
-- Bug : le trigger handle_visit_insert() mettait à jour visits.visit_count
-- (compteur sur la ligne de visite) mais jamais customers.visit_count.
-- Or le Speed-Board lit customer.visit_count depuis la table customers.
-- Cette migration :
--   1. Ajoute la colonne visit_count sur customers
--   2. L'initialise avec le vrai compte actuel (rétroactif)
--   3. Met à jour le trigger pour incrémenter customers.visit_count en O(1)
--   4. Ajoute un index sur (customer_id, shop_id) pour le trigger
-- ============================================================

-- ─── 1. Colonne ─────────────────────────────────────────────────────────────
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS visit_count INT NOT NULL DEFAULT 0;

COMMENT ON COLUMN customers.visit_count IS
  'Dénormalisé par trigger : total des visites. Mis à jour en O(1) à chaque INSERT dans visits.';

-- ─── 2. Initialisation rétroactive (données existantes) ─────────────────────
UPDATE customers c
SET visit_count = (
  SELECT COUNT(*) FROM visits v
  WHERE v.customer_id = c.id AND v.shop_id = c.shop_id
);

-- ─── 3. Index pour la requête du trigger ────────────────────────────────────
CREATE INDEX IF NOT EXISTS visits_customer_shop_idx
  ON visits (customer_id, shop_id);

-- ─── 4. Trigger mis à jour ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_visit_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count    INT;
  v_threshold INT;
BEGIN
  -- Seuil de récompense de la boutique
  SELECT visit_reward_threshold INTO v_threshold
  FROM shops WHERE id = NEW.shop_id;
  v_threshold := COALESCE(v_threshold, 10);

  -- Incrément O(1) sur customers (plus de COUNT(*))
  UPDATE customers
  SET visit_count = visit_count + 1
  WHERE id = NEW.customer_id
  RETURNING visit_count INTO v_count;

  -- Dénormalise sur la ligne de visite
  NEW.visit_count := v_count;

  -- Crée automatiquement un bon à chaque multiple du seuil
  IF v_count % v_threshold = 0 THEN
    INSERT INTO vouchers (shop_id, customer_id, visit_id, discount_pct)
    VALUES (NEW.shop_id, NEW.customer_id, NEW.id, 20)
    ON CONFLICT (shop_id, customer_id, visit_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION handle_visit_insert() IS
  'Incrémente customers.visit_count en O(1), dénormalise sur visits, génère les bons';
