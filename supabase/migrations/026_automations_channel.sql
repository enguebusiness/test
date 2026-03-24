-- Ajout des colonnes canal d'envoi sur automation_configs (migration corrective)
ALTER TABLE automation_configs
  ADD COLUMN IF NOT EXISTS reengagement_channel TEXT NOT NULL DEFAULT 'email',
  ADD COLUMN IF NOT EXISTS birthday_channel     TEXT NOT NULL DEFAULT 'email';
