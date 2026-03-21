-- Migration 013 : ciblage individuel pour les campagnes marketing
--
-- Ajoute target_customer_ids sur campaigns pour permettre de sélectionner
-- manuellement les clientes à cibler, en remplacement du ciblage par tags.
-- Priorité : target_customer_ids > target_tags > tous les clients optés-in.

ALTER TABLE campaigns
  ADD COLUMN IF NOT EXISTS target_customer_ids UUID[] DEFAULT NULL;

COMMENT ON COLUMN campaigns.target_customer_ids IS
  'NULL = filtrage par tags/segments. Sinon, liste exacte des IDs clients ciblés (prioritaire sur target_tags).';
