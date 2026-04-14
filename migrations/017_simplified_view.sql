-- Vue simplifiée pour les gérants gérés en full-service par le consultant
ALTER TABLE shops ADD COLUMN simplified_view INTEGER NOT NULL DEFAULT 0;
