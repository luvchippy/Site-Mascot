-- 0.3.4: per-mascot embedding model config for vector RAG.
-- 0.3.4：每个客服娘自己的向量嵌入模型配置（向量 RAG 用）。
--
-- One row per mascot. `mode` selects the backend:
--   workers-ai : the Workers AI binding (free daily allowance), e.g. @cf/baai/bge-m3
--   custom     : any OpenAI-compatible POST {base_url}{path} with {"model","input"}
--                returning {"data":[{"embedding":[...]}]}
--   off        : keyword (BM25) search only
-- `auth_header` names the header carrying `api_key` ('' = Authorization: Bearer).
-- `path` overrides the embeddings path ('' = /embeddings when base_url ends in /vN,
-- else /v1/embeddings).
--
-- 每位客服娘一行。`mode` 选择后端：
--   workers-ai ：Workers AI 绑定（每日免费额度），例如 @cf/baai/bge-m3
--   custom     ：任意 OpenAI 兼容接口，POST {base_url}{path}，请求体 {"model","input"}，
--                返回 {"data":[{"embedding":[...]}]}
--   off        ：只用关键词（BM25）检索
-- `auth_header` 是携带 `api_key` 的请求头名（空 = Authorization: Bearer）。
-- `path` 覆盖嵌入路径（空 = base_url 以 /vN 结尾时用 /embeddings，否则 /v1/embeddings）。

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
