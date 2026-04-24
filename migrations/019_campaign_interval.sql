-- Intervalle minimum (en jours) entre deux campagnes manuelles broadcast
ALTER TABLE shops ADD COLUMN campaign_interval_days INTEGER DEFAULT 21;
