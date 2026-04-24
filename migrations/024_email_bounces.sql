-- Migration 024 : suivi des bounces email par client
ALTER TABLE customers ADD COLUMN email_bounce_at TEXT;
ALTER TABLE customers ADD COLUMN email_bounce_reason TEXT;
