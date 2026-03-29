-- 041 — Étendre les statuts valides des appointments pour le flow grooming
-- Anciens : scheduled, confirmed, done, cancelled, no_show
-- Nouveaux : + arrived, in_progress, ready, completed

ALTER TABLE appointments
  DROP CONSTRAINT IF EXISTS appointments_status_check;

ALTER TABLE appointments
  ADD CONSTRAINT appointments_status_check
    CHECK (status IN (
      'scheduled',
      'confirmed',
      'arrived',
      'in_progress',
      'ready',
      'completed',
      'done',
      'cancelled',
      'no_show'
    ));
