-- Migration 028 : ajout colonne redeemed_at sur wheel_spins
ALTER TABLE wheel_spins ADD COLUMN IF NOT EXISTS redeemed_at TIMESTAMPTZ;
