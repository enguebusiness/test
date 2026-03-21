-- Migration 017 : Correction du trigger BEFORE INSERT → FK violation à la 10e visite
--
-- Problème : handle_visit_insert() est un BEFORE trigger qui insère dans vouchers
-- avec visit_id = NEW.id. Or la contrainte FK (vouchers.visit_id → visits.id) est
-- IMMEDIATE : elle est vérifiée juste après l'INSERT dans vouchers, avant que la
-- ligne visits ne soit committée. → Violation de clé étrangère à chaque seuil.
--
-- Solution : séparer en deux triggers :
--   1. BEFORE — dénormalise visit_count sur NEW (nécessite BEFORE)
--   2. AFTER  — insère le bon (la ligne visits existe déjà, FK satisfaite)

DROP TRIGGER IF EXISTS on_visit_insert ON visits;
DROP FUNCTION IF EXISTS handle_visit_insert();

-- ─── BEFORE : compteur seulement ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_visit_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) + 1 INTO v_count
  FROM visits
  WHERE customer_id = NEW.customer_id AND shop_id = NEW.shop_id;

  NEW.visit_count := v_count;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_visit_count
  BEFORE INSERT ON visits
  FOR EACH ROW EXECUTE FUNCTION handle_visit_count();

-- ─── AFTER : bon de réduction si seuil atteint ──────────────────────────────
-- NEW.visit_count contient la valeur insérée (définie par le BEFORE trigger).
-- La ligne visits existe → FK vouchers.visit_id satisfaite.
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
