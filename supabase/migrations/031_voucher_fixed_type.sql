-- Migration 031 : Nouveau type de récompense "voucher_fixed" (montant fixe)
--
-- Ajoute la possibilité pour une boutique de définir une récompense en montant fixe
-- ex: -10€ à partir de 100€ d'achat.

-- Nouveaux champs sur la boutique
ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS reward_amount_euros INT,
  ADD COLUMN IF NOT EXISTS reward_min_purchase_euros INT;

-- Élargir le CHECK constraint pour accepter le nouveau type
ALTER TABLE shops DROP CONSTRAINT IF EXISTS shops_reward_type_check;
ALTER TABLE shops ADD CONSTRAINT shops_reward_type_check
  CHECK (reward_type IN ('voucher_pct', 'gift', 'voucher_fixed'));

-- Mise à jour du trigger : copie aussi reward_label depuis la boutique
-- afin que les bons auto-générés affichent le bon libellé dans l'UI vendeur.
CREATE OR REPLACE FUNCTION handle_visit_voucher()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_threshold INT;
  v_discount  INT;
  v_label     TEXT;
BEGIN
  SELECT visit_reward_threshold, visit_reward_discount_pct, reward_label
  INTO v_threshold, v_discount, v_label
  FROM shops WHERE id = NEW.shop_id;

  v_threshold := COALESCE(v_threshold, 10);
  v_discount  := COALESCE(v_discount, 20);

  IF NEW.visit_count % v_threshold = 0 THEN
    INSERT INTO vouchers (shop_id, customer_id, visit_id, discount_pct, reward_label)
    VALUES (NEW.shop_id, NEW.customer_id, NEW.id, v_discount, v_label)
    ON CONFLICT (shop_id, customer_id, visit_id) DO NOTHING;
  END IF;

  RETURN NULL;
END;
$$;
