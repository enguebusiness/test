-- Type de demande de suppression : pseudonymisation ou suppression complète
ALTER TABLE deletion_requests ADD COLUMN deletion_type TEXT NOT NULL DEFAULT 'pseudonymise';
