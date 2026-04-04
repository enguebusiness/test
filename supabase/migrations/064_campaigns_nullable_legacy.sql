-- Migration 064 : rendre les colonnes legacy campaigns nullables
-- message/target_tags/sent_count viennent de 004 et bloquent les nouveaux inserts.

ALTER TABLE campaigns
  ALTER COLUMN message    DROP NOT NULL,
  ALTER COLUMN sent_count DROP NOT NULL;

ALTER TABLE campaigns
  ALTER COLUMN message    SET DEFAULT NULL,
  ALTER COLUMN sent_count SET DEFAULT 0;

NOTIFY pgrst, 'reload schema';
