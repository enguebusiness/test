-- Migration 016 : Suppression du blocage anti-fraude rigide
--
-- Avant : index unique sur (shop_id, customer_id, bucket_3h) bloquait toute
--         deuxième visite dans la même fenêtre de 3h au niveau PostgreSQL.
-- Après : contrôle applicatif souple — si < 30 min, demande confirmation
--         à la vendeuse. La gérante reste maître du compteur.

DROP INDEX IF EXISTS visits_antifraud_3h_idx;
DROP FUNCTION IF EXISTS antifraud_time_bucket(TIMESTAMPTZ);

-- Supprimer aussi la colonne visit_cooldown_hours qui ne sert plus
-- (la logique de confirmation est fixée à 30 min côté applicatif)
ALTER TABLE shops DROP COLUMN IF EXISTS visit_cooldown_hours;
