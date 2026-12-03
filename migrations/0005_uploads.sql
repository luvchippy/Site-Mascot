-- Short-lived visitor uploads (images a visitor shows the mascot).
-- 访客临时上传（访客给站娘看的图片）。
--
-- Storage choice: D1, not R2 or KV.
--   * R2 needs the account to enable R2 first (a payment method), which breaks
--     the "one click, nothing to configure" promise.
--   * KV has no per-row TTL cheaply and is a poor fit for binary blobs.
--   * D1 rows are capped by the Worker at 600 KB of base64, and "delete when the
--     conversation ends" is one DELETE statement.
-- Files are never kept: expires_at is +30 minutes, and every upload/chat call
-- sweeps the expired rows for that site.
--
-- 存储选型：用 D1，不用 R2 或 KV。
--   * R2 要先给账号开通（需要绑卡），会破坏「一键部署、什么都不用配」；
--   * KV 逐行 TTL 不方便，也不适合放二进制；
--   * D1 行由 Worker 自己限制在 600 KB base64 以内，「会话结束即删」就是一句 DELETE。
-- 图片不长期保存：expires_at 为 30 分钟后，每次上传/对话都会顺手清掉本站过期行。

CREATE TABLE IF NOT EXISTS uploads (
  id         TEXT PRIMARY KEY,
  site_id    TEXT NOT NULL,
  session    TEXT NOT NULL DEFAULT '',
  mime       TEXT NOT NULL DEFAULT 'image/jpeg',
  bytes      INTEGER NOT NULL DEFAULT 0,
  data       TEXT NOT NULL,             -- base64, no data: prefix / base64，不带 data: 前缀
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_uploads_site ON uploads(site_id, expires_at);
