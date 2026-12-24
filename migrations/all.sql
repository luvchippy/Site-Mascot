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
  n           INTEGER NOT NULL DEFAULT 0,
  -- JSON array of floats from the embedding model ('' = not embedded yet)
  -- 嵌入模型输出的 JSON 浮点数组（空 = 尚未向量化）
  embedding   TEXT NOT NULL DEFAULT '',
  embedding_model TEXT NOT NULL DEFAULT ''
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
  -- 0 = do not send a temperature parameter, 1 = send it / 0=不发 temperature，1=发送
  temperature_enabled INTEGER NOT NULL DEFAULT 0,
  max_tokens  INTEGER NOT NULL DEFAULT 512,
  -- CSV of declared capabilities: "text", "text,image" / 声明的能力，逗号分隔
  caps        TEXT NOT NULL DEFAULT 'text',
  -- custom chat path and model list path ('' = defaults) / 自定义对话路径与模型列表路径
  route_path  TEXT NOT NULL DEFAULT '',
  models_path TEXT NOT NULL DEFAULT '',
  -- custom header carrying the API key ('' = Authorization: Bearer / x-api-key)
  -- 携带 API Key 的自定义请求头（空 = Authorization: Bearer 或 x-api-key）
  auth_header TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
-- 0.3: questions (visitor questions worth remembering) and model usage.
-- 0.3：重要访客问题与模型调用用量。
--
-- `questions` holds questions visitors asked that the mascot could not answer, that
-- triggered a hand-off, or that the operator starred. They are grouped at read
-- time by normalised text and by site/status, not by a background job.
-- “questions” 存访客问过但站娘答不上、触发了转人工、或站长标星的问题。
-- 读取时按归一化文本与站点/状态分组，不依赖后台任务。
-- 0.3.4: per-mascot embedding model config for vector RAG.
-- 0.3.4：每个客服娘的向量嵌入模型配置（向量 RAG 用）。
-- mode: workers-ai | custom | off; auth_header '' = Authorization: Bearer;
-- path '' = /v1/embeddings (or /embeddings when base_url ends in /vN).
CREATE TABLE IF NOT EXISTS embedding_configs (
  site_id     TEXT PRIMARY KEY,
  mode        TEXT NOT NULL DEFAULT 'workers-ai',
  model       TEXT NOT NULL DEFAULT '@cf/baai/bge-m3',
  base_url    TEXT NOT NULL DEFAULT '',
  api_key     TEXT NOT NULL DEFAULT '',
  auth_header TEXT NOT NULL DEFAULT '',
  path        TEXT NOT NULL DEFAULT '',
  updated_at  INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS questions (
  id          TEXT PRIMARY KEY,
  site_id     TEXT NOT NULL,
  session     TEXT NOT NULL DEFAULT '',
  text        TEXT NOT NULL,
  norm        TEXT NOT NULL,
  answer      TEXT NOT NULL DEFAULT '',
  source      TEXT NOT NULL DEFAULT '',
  hits        INTEGER NOT NULL DEFAULT 0,
  handoff     INTEGER NOT NULL DEFAULT 0,
  starred     INTEGER NOT NULL DEFAULT 0,
  resolved    INTEGER NOT NULL DEFAULT 0,
  count       INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_questions_site ON questions(site_id, updated_at);

-- One row per model call. `provider_kind` is the wire format, `provider_id` the
-- shared provider row ('' for the inline config), `model` the model id used.
-- 每次模型调用一行：`provider_kind` 是协议类型，`provider_id` 是共享提供商
--（内联配置为空字符串），`model` 是实际使用的模型 id。
CREATE TABLE IF NOT EXISTS model_usage (
  id            TEXT PRIMARY KEY,
  site_id       TEXT NOT NULL,
  day           TEXT NOT NULL,
  provider_id   TEXT NOT NULL DEFAULT '',
  provider_kind TEXT NOT NULL DEFAULT '',
  model         TEXT NOT NULL DEFAULT '',
  ok            INTEGER NOT NULL DEFAULT 1,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens  INTEGER NOT NULL DEFAULT 0,
  ms            INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_model_usage_site ON model_usage(site_id, created_at);
CREATE INDEX IF NOT EXISTS idx_model_usage_day ON model_usage(day);
