-- Migration 021 : Suivi des notifications "re-engagement" Jour 30
--
-- wake_up_sent_at : timestamp de la dernière notification de re-engagement envoyée.
-- La fonction wake-up-push vérifie que cette colonne est NULL avant d'envoyer.

ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS wake_up_sent_at TIMESTAMPTZ;

-- ─── Planification (à exécuter manuellement après activation de pg_cron + pg_net)
-- Dans Supabase Dashboard → Database → Extensions, activer pg_cron et pg_net.
-- Puis dans SQL Editor :
--
-- SELECT cron.schedule(
--   'wake-up-push-daily',
--   '0 10 * * *',
--   $$
--   SELECT net.http_post(
--     url := 'https://<project-ref>.supabase.co/functions/v1/wake-up-push',
--     headers := '{"Authorization": "Bearer <service_role_key>", "Content-Type": "application/json"}'::jsonb,
--     body := '{}'::jsonb
--   );
--   $$
-- );
