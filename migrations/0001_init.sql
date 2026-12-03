-- Site-Mascot schema v1
-- Site-Mascot 数据库结构 v1
-- Everything lives in a single D1 database. No vector store, no queue, no cron.
-- 所有数据都在一个 D1 数据库里：没有向量库、没有队列、没有定时任务。

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sites (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  public_key  TEXT NOT NULL UNIQUE,
  origin      TEXT NOT NULL DEFAULT '',      -- comma separated list, '' = allow any
  config      TEXT NOT NULL DEFAULT '{}',    -- JSON, see SiteConfig in src/types.ts
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS docs (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  title       TEXT NOT NULL,
  source      TEXT NOT NULL DEFAULT '',
  kind        TEXT NOT NULL DEFAULT 'text',  -- text | url | md | faq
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