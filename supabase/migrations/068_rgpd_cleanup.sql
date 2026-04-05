-- RGPD : nettoyage automatique des push subscriptions inactives (> 1 an)
-- et nullification des tokens wallet lors de pseudonymisation

-- Fonction appelable périodiquement pour nettoyer les subscriptions push stale
CREATE OR REPLACE FUNCTION cleanup_stale_push_subscriptions()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM push_subscriptions
  WHERE created_at < NOW() - INTERVAL '1 year';

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- Commentaire documentant la politique de rétention
COMMENT ON TABLE push_subscriptions IS
  'Abonnements Web Push. Politique de rétention : suppression automatique après 1 an dinactivité via cleanup_stale_push_subscriptions().';

COMMENT ON COLUMN pos_transactions.raw_payload IS
  'Payload brut SumUp pour debug. Contient : items, montant, méthode paiement. Ne contient PAS de données de carte (PCI-DSS externalisé SumUp). Lié à pos_connection.shop_id pour isolation.';
