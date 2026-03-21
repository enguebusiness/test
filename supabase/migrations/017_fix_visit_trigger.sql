-- Migration 017 : Correction du trigger de visite (deux bugs)
--
-- Bug 1 — FK violation à chaque seuil de récompense
--   Le trigger BEFORE INSERT insérait dans vouchers avec visit_id = NEW.id,
--   mais la contrainte FK (vouchers.visit_id → visits.id IMMEDIATE) échoue
--   car la ligne visits n'existe pas encore dans un BEFORE trigger.
--   → Solution : séparer en BEFORE (compteur) + AFTER (bon).
--
-- Bug 2 — customers.visit_count jamais incrémenté depuis migration 014
--   La migration 014 a réécrit handle_visit_insert() en revenant à COUNT(*)+1
--   et a omis le UPDATE customers SET visit_count = visit_count + 1 de la
--   migration 005. Le Speed-Board lit customers.visit_count → stuck à l'ancienne valeur.
--   → Solution : restaurer l'incrément O(1) dans le BEFORE trigger.
--   → Fix rétroactif : recalculer visit_count pour tous les customers.

DROP TRIGGER IF EXISTS on_visit_insert ON visits;
DROP FUNCTION IF EXISTS handle_visit_insert();
DROP TRIGGER IF EXISTS on_visit_count ON visits;
DROP TRIGGER IF EXISTS on_visit_voucher ON visits;
DROP FUNCTION IF EXISTS handle_visit_count();
DROP FUNCTION IF EXISTS handle_visit_voucher();

-- ─── Fix rétroactif : recalcule customers.visit_count ────────────────────────
UPDATE customers c
SET visit_count = (
  SELECT COUNT(*) FROM visits v
  WHERE v.customer_id = c.id AND v.shop_id = c.shop_id
);

-- ─── BEFORE : O(1) increment customers + dénormalise sur visits ─────────────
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

CREATE TRIGGER on_visit_count
  BEFORE INSERT ON visits
  FOR EACH ROW EXECUTE FUNCTION handle_visit_count();

-- ─── AFTER : crée le bon si seuil atteint ───────────────────────────────────
-- La ligne visits existe maintenant → FK vouchers.visit_id satisfaite.
-- NEW.visit_count contient la valeur finale (définie par le BEFORE trigger).
CREATE OR REPLACE FUNCTION handle_visit_voucher()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_threshold INT;
  v_discount  INT;
BEGIN
  SELECT visit_reward_threshold, visit_reward_discount_pct
  INTO v_threshold, v_discount
  FROM shops WHERE id = NEW.shop_id;

  v_threshold := COALESCE(v_threshold, 10);
  v_discount  := COALESCE(v_discount, 20);

  IF NEW.visit_count % v_threshold = 0 THEN
    INSERT INTO vouchers (shop_id, customer_id, visit_id, discount_pct)
    VALUES (NEW.shop_id, NEW.customer_id, NEW.id, v_discount)
    ON CONFLICT (shop_id, customer_id, visit_id) DO NOTHING;
  END IF;

  RETURN NULL;
END;
$$;

CREATE TRIGGER on_visit_voucher
  AFTER INSERT ON visits
  FOR EACH ROW EXECUTE FUNCTION handle_visit_voucher();
