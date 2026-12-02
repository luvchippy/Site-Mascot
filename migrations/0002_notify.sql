-- Outbound hand-off notifications. One row per delivered ping, used to keep a
-- single conversation from spamming the operator's phone.
CREATE TABLE IF NOT EXISTS notify_log (
  id         TEXT PRIMARY KEY,
  site_id    TEXT NOT NULL,
  session    TEXT NOT NULL,
  channel    TEXT NOT NULL DEFAULT '',
  ok         INTEGER NOT NULL DEFAULT 0,
  at         INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notify_site ON notify_log(site_id, at);