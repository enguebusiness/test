-- 042 — Automatisation anniversaire animal
ALTER TABLE automation_configs
  ADD COLUMN IF NOT EXISTS pet_birthday_enabled  BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS pet_birthday_subject  TEXT    DEFAULT 'Joyeux anniversaire {petName} ! 🐾',
  ADD COLUMN IF NOT EXISTS pet_birthday_message  TEXT    DEFAULT 'Bonjour {firstName}, aujourd''hui c''est l''anniversaire de {petName} ! Toute l''équipe lui souhaite une belle journée. Un petit cadeau l''attend à sa prochaine séance chez {shopName}.';
