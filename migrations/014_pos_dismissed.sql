-- Transactions SumUp écartées temporairement (24h avant suppression définitive)
ALTER TABLE pos_transactions ADD COLUMN dismissed_at TEXT;
