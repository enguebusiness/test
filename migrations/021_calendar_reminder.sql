-- Alerte préparation J-30 (distincte de l'alerte urgente J-10)
ALTER TABLE campaign_calendar ADD COLUMN reminder_sent_at TEXT;
