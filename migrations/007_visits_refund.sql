-- Migration 007 : remboursements sur les visites
ALTER TABLE visits ADD COLUMN refunded_amount REAL;       -- montant remboursé (euros)
ALTER TABLE visits ADD COLUMN refunded_items  TEXT;       -- JSON array de noms d'articles remboursés
