-- 0.3.3: custom auth header for providers that do not use Authorization: Bearer.
-- 0.3.3：给不使用 Authorization: Bearer 的提供商（例如 Dots 的 api-key 头）用的自定义鉴权请求头。
--
-- `auth_header` is the header name that carries the API key, e.g. `api-key`.
-- Empty = default: Authorization: Bearer for OpenAI/Responses, x-api-key for Anthropic.
-- `auth_header` 是携带 API Key 的请求头名，例如 `api-key`。
-- 留空 = 默认：OpenAI/Responses 用 Authorization: Bearer，Anthropic 用 x-api-key。

ALTER TABLE providers ADD COLUMN auth_header TEXT NOT NULL DEFAULT '';
