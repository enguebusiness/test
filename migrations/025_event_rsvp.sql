-- RSVP événements : réponses 👍/👎 des clients aux campagnes événementielles
CREATE TABLE IF NOT EXISTS event_rsvp (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  shop_id     TEXT NOT NULL,
  campaign_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  response    TEXT NOT NULL CHECK(response IN ('yes', 'no')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  UNIQUE(shop_id, campaign_id, customer_id)
);

CREATE INDEX IF NOT EXISTS idx_event_rsvp_campaign ON event_rsvp(campaign_id, shop_id);
CREATE INDEX IF NOT EXISTS idx_event_rsvp_customer ON event_rsvp(customer_id, shop_id);
