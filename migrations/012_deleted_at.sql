-- Colonne deleted_at sur les clients pseudonymisés (RGPD art. 17)
ALTER TABLE customers ADD COLUMN deleted_at TEXT;
