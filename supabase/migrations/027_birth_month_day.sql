-- Remplacement de birth_date (DATE, collectait l'année) par birth_month_day (TEXT "MM-DD")
-- Principe : minimisation des données — on ne stocke que le jour et le mois

ALTER TABLE customers ADD COLUMN IF NOT EXISTS birth_month_day TEXT;

-- Migrer les éventuelles données existantes (date → "MM-DD")
UPDATE customers
SET birth_month_day = to_char(birth_date, 'MM-DD')
WHERE birth_date IS NOT NULL AND birth_month_day IS NULL;

ALTER TABLE customers DROP COLUMN IF EXISTS birth_date;
