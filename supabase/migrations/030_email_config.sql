-- Migration 030 : configuration email par boutique
ALTER TABLE shops ADD COLUMN IF NOT EXISTS email_header_bg_color VARCHAR(20);
ALTER TABLE shops ADD COLUMN IF NOT EXISTS email_header_logo_url TEXT;
