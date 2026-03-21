-- Migration 018 : Fix customers.visit_count non incrémenté depuis migration 014
--
-- La migration 014 a réécrit handle_visit_insert() en oubliant le
-- UPDATE customers SET visit_count = visit_count + 1 de la migration 005.
-- La migration 017 (BEFORE+AFTER split) a aussi omis cet incrément.
-- Résultat : customers.visit_count est figé → le Speed-Board affiche "1 passage".
--
-- Cette migration :
--   1. Recalcule visit_count pour tous les customers existants (fix rétroactif)
--   2. Met à jour handle_visit_count() pour incrémenter en O(1)

-- ─── 1. Fix rétroactif ───────────────────────────────────────────────────────
UPDATE customers c
SET visit_count = (
  SELECT COUNT(*) FROM visits v
  WHERE v.customer_id = c.id AND v.shop_id = c.shop_id
);

-- ─── 2. Trigger BEFORE : incrément O(1) ─────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_visit_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count INT;
BEGIN
  UPDATE customers
  SET visit_count = visit_count + 1
  WHERE id = NEW.customer_id
  RETURNING visit_count INTO v_count;

  NEW.visit_count := v_count;
  RETURN NEW;
END;
$$;
