-- Trace la date d'envoi de l'email de bienvenue par client
-- NULL = ancien client (avant le suivi) ou envoi échoué
ALTER TABLE customers ADD COLUMN welcome_email_sent_at TEXT;
