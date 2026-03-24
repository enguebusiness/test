-- ── Marketing Automatisé ────────────────────────────────────────────────────

-- Champs clients pour les automatisations
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS birth_date            DATE,
  ADD COLUMN IF NOT EXISTS last_visit_at         TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reengagement_sent_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS birthday_sent_year    INT;

-- Mise à jour de last_visit_at à chaque passage
CREATE OR REPLACE FUNCTION update_customer_last_visit()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE customers
  SET last_visit_at = NEW.created_at
  WHERE id = NEW.customer_id
    AND (last_visit_at IS NULL OR last_visit_at < NEW.created_at);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_visit_update_last_visit ON visits;
CREATE TRIGGER on_visit_update_last_visit
  AFTER INSERT ON visits
  FOR EACH ROW
  EXECUTE FUNCTION update_customer_last_visit();

-- Remplir last_visit_at pour les données existantes
UPDATE customers c
SET last_visit_at = (
  SELECT MAX(v.created_at)
  FROM visits v
  WHERE v.customer_id = c.id
)
WHERE visit_count > 0 AND last_visit_at IS NULL;

-- Configuration des automatisations par boutique
CREATE TABLE IF NOT EXISTS automation_configs (
  shop_id                UUID        PRIMARY KEY REFERENCES shops(id) ON DELETE CASCADE,
  reengagement_enabled   BOOLEAN     NOT NULL DEFAULT false,
  reengagement_days      INT         NOT NULL DEFAULT 30,
  reengagement_channel   TEXT        NOT NULL DEFAULT 'email',  -- 'email' | 'push'
  reengagement_subject   TEXT        NOT NULL DEFAULT 'On ne vous a pas vue depuis un moment…',
  reengagement_message   TEXT        NOT NULL DEFAULT 'Bonjour {prénom}, vous nous manquez ! Revenez nous voir, un petit cadeau vous attend peut-être 😊',
  birthday_enabled       BOOLEAN     NOT NULL DEFAULT false,
  birthday_channel       TEXT        NOT NULL DEFAULT 'email',  -- 'email' | 'push'
  birthday_subject       TEXT        NOT NULL DEFAULT '🎂 Joyeux anniversaire !',
  birthday_message       TEXT        NOT NULL DEFAULT 'Bonjour {prénom}, toute l''équipe vous souhaite un très joyeux anniversaire ! 🎂🎉',
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);
