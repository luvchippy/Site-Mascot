-- 0.3.1: provider routing & model discovery settings.
-- 0.3.1：提供商的路由路径、模型列表路径，以及温度开关。
--
-- `temperature_enabled`: SQLite has no boolean; 0 = don't send a temperature
-- parameter at all (some reasoning models reject it), 1 = send it.
-- `route_path`: override the chat path (default from the wire format, e.g.
--   /chat/completions, /messages, /responses).
-- `models_path`: where to GET the model list (default /v1/models; Zhipu uses
--   /v4/models).
--
-- `temperature_enabled`：SQLite 没有布尔类型；0 = 完全不发 temperature 参数
-- （有些推理模型会拒绝），1 = 发送。
-- `route_path`：自定义对话路径（默认按协议：/chat/completions、/messages、/responses）。
-- `models_path`：获取模型列表的路径（默认 /v1/models；智谱是 /v4/models）。

ALTER TABLE providers ADD COLUMN temperature_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE providers ADD COLUMN route_path TEXT NOT NULL DEFAULT '';
ALTER TABLE providers ADD COLUMN models_path TEXT NOT NULL DEFAULT '';
