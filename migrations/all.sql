-- Site-Mascot - complete schema in one file.
-- Site-Mascot —— 完整建表脚本（单文件版）。
--
-- Use this when the D1 dashboard's SQL editor refuses the three separate
-- migrations ("No SQL statements detected."). Paste the whole file into
-- Storage & Databases -> D1 -> your database -> Console, then Run.
--
-- 当 D1 控制台的 SQL 编辑器不认三个分拆的 migration（提示
-- "No SQL statements detected."）时用这个文件：整段粘贴到
-- Storage & Databases -> D1 -> 你的数据库 -> Console，点 Run。
--
-- Every statement is idempotent: running it twice is harmless.
-- 每条语句都是幂等的（IF NOT EXISTS），重复执行无副作用。
-- The Worker also runs this file automatically on the first request
-- (src/schema.ts), so you never have to paste it by hand.
-- Worker 首次请求也会自动执行本文件（src/schema.ts），通常根本不用手动粘贴。

CREATE TABLE IF NOT EXISTS sites (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  public_key  TEXT NOT NULL UNIQUE,
  origin      TEXT NOT NULL DEFAULT '',
  config      TEXT NOT NULL DEFAULT '{}',
  provider_id TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS docs (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  title       TEXT NOT NULL,
  source      TEXT NOT NULL DEFAULT '',
  kind        TEXT NOT NULL DEFAULT 'text',
  chars       INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_docs_site ON docs(site_id);

CREATE TABLE IF NOT EXISTS chunks (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  doc_id      TEXT NOT NULL,
  ord         INTEGER NOT NULL,
  body        TEXT NOT NULL,
  n           INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_chunks_site ON chunks(site_id);
CREATE INDEX IF NOT EXISTS idx_chunks_doc  ON chunks(doc_id);

CREATE TABLE IF NOT EXISTS faqs (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  q           TEXT NOT NULL,
  a           TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_faqs_site ON faqs(site_id);

CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  session     TEXT NOT NULL,
  role        TEXT NOT NULL,
  body        TEXT NOT NULL,
  sources     TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_msg_site ON messages(site_id, created_at);

CREATE TABLE IF NOT EXISTS api_keys (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  prefix      TEXT NOT NULL,
  hash        TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  last_used   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_keys_site ON api_keys(site_id);

CREATE TABLE IF NOT EXISTS usage (
  site_id     TEXT NOT NULL,
  day         TEXT NOT NULL,
  ip          TEXT NOT NULL,
  chats       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (site_id, day, ip)
);

CREATE TABLE IF NOT EXISTS uploads (
  id         TEXT PRIMARY KEY,
  site_id    TEXT NOT NULL,
  session    TEXT NOT NULL DEFAULT '',
  mime       TEXT NOT NULL DEFAULT 'image/jpeg',
  bytes      INTEGER NOT NULL DEFAULT 0,
  data       TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_uploads_site ON uploads(site_id, expires_at);

CREATE TABLE IF NOT EXISTS notify_log (
  id         TEXT PRIMARY KEY,
  site_id    TEXT NOT NULL,
  session    TEXT NOT NULL,
  channel    TEXT NOT NULL DEFAULT '',
  ok         INTEGER NOT NULL DEFAULT 0,
  at         INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notify_site ON notify_log(site_id, at);

CREATE TABLE IF NOT EXISTS providers (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'openai',
  base_url    TEXT NOT NULL DEFAULT '',
  api_key     TEXT NOT NULL DEFAULT '',
  model       TEXT NOT NULL DEFAULT '',
  temperature REAL NOT NULL DEFAULT 0.3,
  max_tokens  INTEGER NOT NULL DEFAULT 512,
  -- CSV of declared capabilities: "text", "text,image" / 声明的能力，逗号分隔
  caps        TEXT NOT NULL DEFAULT 'text',
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);