-- Multiple AI providers, and each mascot picks one.
--
-- A "provider" is wherever the words come from: the Workers AI binding, or any
-- OpenAI-compatible endpoint (Zhipu, DeepSeek, Groq, OpenRouter, Ollama, …).
-- Keeping them in their own table means one key can serve several mascots, and
-- rotating a key is one edit instead of five.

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
ALTER TABLE sites ADD COLUMN provider_id TEXT NOT NULL DEFAULT '';