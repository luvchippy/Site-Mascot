-- Declared capabilities per provider, and the extra wire formats.
-- 每个提供商声明自己的能力，以及新增的几种协议。
--
-- "caps" is a CSV of what the endpoint can accept: currently "text" and "image".
-- It is a *declaration*, not a probe: the console shows it, and image input is
-- only offered when the operator said the model supports it.
--
-- “caps”是逗号分隔的能力声明，目前是 “text” 和 “image”。它是**声明**而不是探测：
-- 控制台展示它，只有运营者勾了图像，界面上才会出现图像输入。
--
-- Older installs get this column added at runtime by src/schema.ts, so this file
-- is for fresh databases and for people who run the SQL by hand.
-- 旧库由 src/schema.ts 在运行时补列；本文件供新库和手动执行 SQL 的人使用。

ALTER TABLE providers ADD COLUMN caps TEXT NOT NULL DEFAULT 'text';
