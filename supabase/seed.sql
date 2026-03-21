-- ============================================================
-- Seed : Initialisation d'une instance client
-- ============================================================
-- Ce fichier crée une boutique de démonstration et un utilisateur admin.
-- Adapter avant chaque déploiement client.
-- ============================================================

-- ─── 1. Boutique ────────────────────────────────────────────────────────────
INSERT INTO shops (
  id,
  slug,
  name,
  admin_email,
  theme,
  lat,
  lng,
  visit_reward_threshold,
  visit_cooldown_hours
)
VALUES (
  'a0000000-0000-0000-0000-000000000001',
  'boutique-demo',
  'Récurrence — Démo',
  'admin@boutique-demo.fr',
  '{
    "primaryColor": "#1a1a2e",
    "secondaryColor": "#e8c547",
    "accentColor": "#f0e6c8"
  }'::jsonb,
  48.8566,   -- Paris latitude
  2.3522,    -- Paris longitude
  10,
  3
)
ON CONFLICT (slug) DO NOTHING;

-- ─── 2. Clients de démonstration ────────────────────────────────────────────
INSERT INTO customers (shop_id, email, first_name, opted_in, opted_in_at)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'marie@exemple.fr', 'Marie', true, NOW() - INTERVAL '30 days'),
  ('a0000000-0000-0000-0000-000000000001', 'sophie@exemple.fr', 'Sophie', true, NOW() - INTERVAL '20 days'),
  ('a0000000-0000-0000-0000-000000000001', 'claire@exemple.fr', 'Claire', false, NULL)
ON CONFLICT (shop_id, email) DO NOTHING;

-- ─── 3. Visites de démonstration pour Marie (9 visites → prochaine = remise) ──
DO $$
DECLARE
  v_customer_id UUID;
  i INT;
BEGIN
  SELECT id INTO v_customer_id
  FROM customers
  WHERE email = 'marie@exemple.fr' AND shop_id = 'a0000000-0000-0000-0000-000000000001';

  FOR i IN 1..9 LOOP
    INSERT INTO visits (shop_id, customer_id, tags, created_at)
    VALUES (
      'a0000000-0000-0000-0000-000000000001',
      v_customer_id,
      ARRAY['Robe', 'Accessoire'],
      NOW() - INTERVAL '1 day' * (9 - i + 1) - INTERVAL '4 hours' * i
    );
  END LOOP;
END;
$$;

-- ─── 4. Visites de démonstration pour Sophie (5 visites) ────────────────────
DO $$
DECLARE
  v_customer_id UUID;
  i INT;
BEGIN
  SELECT id INTO v_customer_id
  FROM customers
  WHERE email = 'sophie@exemple.fr' AND shop_id = 'a0000000-0000-0000-0000-000000000001';

  FOR i IN 1..5 LOOP
    INSERT INTO visits (shop_id, customer_id, tags, created_at)
    VALUES (
      'a0000000-0000-0000-0000-000000000001',
      v_customer_id,
      ARRAY['Haut'],
      NOW() - INTERVAL '3 days' * (5 - i + 1)
    );
  END LOOP;
END;
$$;
