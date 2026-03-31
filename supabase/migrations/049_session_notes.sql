-- 049 — Notes de séance (soins utilisés, shampooings)
ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS session_notes TEXT;
