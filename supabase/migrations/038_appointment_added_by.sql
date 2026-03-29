-- Migration 038 : Nom du prestataire sur les rendez-vous

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS added_by TEXT;
