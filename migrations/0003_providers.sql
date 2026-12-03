-- Multiple AI providers, and each mascot picks one.
-- 多家 AI 提供商，每位客服娘挑一个。
--
-- A "provider" is wherever the words come from: the Workers AI binding, or any
-- OpenAI-compatible endpoint (Zhipu, DeepSeek, Groq, OpenRouter, Ollama, …).
-- Keeping them in their own table means one key can serve several mascots, and
-- rotating a key is one edit instead of five.
--
-- “提供商”就是回答从哪来：Workers AI 绑定，或任意 OpenAI 兼容端点
-- （智谱、DeepSeek、Groq、OpenRouter、Ollama……）。单独建表的好处是
-- 一个 Key 能给多位客服娘用，换 Key 只改一处，不用改五处。

CREATE TABLE IF NOT EXISTS providers (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'openai',   -- 'workers-ai' | 'openai'
  base_url    TEXT NOT NULL DEFAULT '',
  api_key     TEXT NOT NULL DEFAULT '',
  model       TEXT NOT NULL DEFAULT '',
  temperature REAL NOT NULL DEFAULT 0.3,
  max_tokens  INTEGER NOT NULL DEFAULT 512,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

-- Which provider a mascot answers with. Empty string = fall back to the model
-- block stored inside the mascot's own config (pre-provider installs).
-- 客服娘用哪个提供商回答。空字符串 = 回退到该客服娘自己 config 里的
-- model 配置（兼容早期没有 providers 表的安装）。
ALTER TABLE sites ADD COLUMN provider_id TEXT NOT NULL DEFAULT '';