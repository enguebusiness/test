-- Migration 014 : Paramètres boutique configurables
--
-- 1. visit_tags TEXT[] sur shops (liste de tags pilotable par la gérante)
-- 2. visit_reward_discount_pct INT sur shops (% de remise configurable)
-- 3. spend_range TEXT sur visits (fourchette de dépense optionnelle)
-- 4. Mise à jour du trigger pour utiliser visit_reward_discount_pct

-- ─── Tags de visite configurables ───────────────────────────────────────────
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS visit_tags TEXT[] NOT NULL DEFAULT ARRAY[
    'Robe', 'Haut', 'Bas', 'Accessoire',
    'Chaussures', 'Veste / Manteau', 'Lingerie', 'Autre'
  ];

COMMENT ON COLUMN shops.visit_tags IS
  'Liste des tags de visite affichés en boutique, gérables par la gérante.';

-- ─── Remise configurable ────────────────────────────────────────────────────
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS visit_reward_discount_pct INT NOT NULL DEFAULT 20;

COMMENT ON COLUMN shops.visit_reward_discount_pct IS
  'Pourcentage de remise accordé lorsque le seuil de visites est atteint.';

-- ─── Fourchette de dépense sur les visites ──────────────────────────────────
ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS spend_range TEXT
  CHECK (spend_range IN ('<50', '50-100', '100-200', '200+'));

COMMENT ON COLUMN visits.spend_range IS
  'Fourchette de dépense estimée lors de la visite (optionnelle, non obligatoire). Base RGPD : intérêt légitime dans le cadre du programme de fidélité consenti.';

-- ─── Mise à jour du trigger : utilise visit_reward_discount_pct ─────────────
CREATE OR REPLACE FUNCTION handle_visit_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count       INT;
  v_threshold   INT;
  v_discount    INT;
BEGIN
  SELECT visit_reward_threshold, visit_reward_discount_pct
    INTO v_threshold, v_discount
    FROM shops WHERE id = NEW.shop_id;

  v_threshold := COALESCE(v_threshold, 10);
  v_discount  := COALESCE(v_discount, 20);

  SELECT COUNT(*) + 1 INTO v_count
    FROM visits
    WHERE customer_id = NEW.customer_id AND shop_id = NEW.shop_id;

  NEW.visit_count := v_count;

  IF v_count % v_threshold = 0 THEN
    INSERT INTO vouchers (shop_id, customer_id, visit_id, discount_pct)
    VALUES (NEW.shop_id, NEW.customer_id, NEW.id, v_discount)
    ON CONFLICT (shop_id, customer_id, visit_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
