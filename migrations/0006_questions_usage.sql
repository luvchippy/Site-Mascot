-- 0.3: questions (visitor questions worth remembering) and model usage.
-- 0.3：重要访客问题与模型调用用量。
--
-- `questions` holds questions visitors asked that the mascot could not answer, that
-- triggered a hand-off, or that the operator starred. They are grouped at read
-- time by normalised text and by site/status, not by a background job.
-- “questions” 存访客问过但站娘答不上、触发了转人工、或站长标星的问题。
-- 读取时按归一化文本与站点/状态分组，不依赖后台任务。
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
