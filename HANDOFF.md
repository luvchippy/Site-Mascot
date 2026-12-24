# Site-Mascot 交接文档 / Handoff

> 生成时间：2026-12-23
> 仓库：`D:\code\dsh\program\Site-Mascot`（唯一远程 = GitHub `luvchippy/Site-Mascot`，开发分支 `dev`，稳定后合并到 `main`；`luvchoppy/Site-Mascot` 已删除）
> 线上：<https://site-mascot.zht93060-7b7.workers.dev>（zht93060@gmail.com Cloudflare 账号的 Worker）/ <https://site-mascot.zht93060.workers.dev>（真实站点 napi.luvz.top 使用的旧 Worker，由 luvchippy 仓库 Workers Builds 自动部署）/ <https://luvchippy.github.io/Site-Mascot/>（介绍页）

---

## 0.9 0.3 版本（本会话）——先读这一段

| 项目 | 状态 |
|---|---|
| 版本 | **0.3.4**（package.json / /v1/health / 控制台侧栏 v0.3.4 / 挂件 version） |
| 0.3.4 新功能 | ① **可配置的向量嵌入后端（RAG）**：`migrations/0010_embedding_configs.sql` 新增 `embedding_configs` 表（site_id 主键、mode、model、base_url、api_key、auth_header、path、updated_at），`src/schema.ts` 探针已含该表；`src/embeddings.ts` 重写为 `EmbeddingSettings` + `embedTexts(env, settings, texts)`：`workers-ai` 模式走 Workers AI 绑定（默认 `@cf/baai/bge-m3`，可选 `WORKERS_AI_EMBEDDING_MODELS` 里的 6 个免费模型），`custom` 模式走任意 OpenAI 兼容 `POST {baseUrl}{path}`（`{"model","input"}` → `{"data":[{"embedding":[...]}]}`，也兼容 `embeddings[][]`），支持自定义 Base URL / 模型 ID / API Key / 鉴权请求头 / 嵌入路径，`off` 关闭；`embeddingKey()` 写入 `chunks.embedding_model`，换模型后旧向量不会被混用。`src/db.ts` 新增 `getEmbeddingConfig/saveEmbeddingConfig`，删除站点时一并清理。② **入库全量向量化并改进检索**：`ingest()`（URL 爬取页面、文件、粘贴文本全部经过它）用站点当前嵌入配置自动生成向量；`search()` 读取站点配置后做 BM25 + 余弦混合检索（RRF K=60，仅向量命中阈值 0.55），没有可用后端时完全退回 BM25。③ **管理接口**：`GET /api/sites/:id/embeddings`（状态：mode/model/baseUrl/authHeader/path/hasKey/key/available/workersAi/models/total/embedded，不回传 apiKey）、`PUT /api/sites/:id/embeddings`（保存配置，留空 apiKey 保留旧 Key，校验 custom 的 Base URL 与 authHeader 字符）、`POST /api/sites/:id/embeddings/test`（嵌入 "ping"，返回 dims/ms）、`POST /api/sites/:id/embeddings`（为全部知识块重建向量，失败返回 502 并报告已完成数）、`POST /api/sites/:id/embeddings/search`（不花模型 Token 的检索测试，返回标题/分数/余弦/摘要）。④ **控制台知识库「语义检索（RAG）」卡片升级**：选择 Workers AI（免费）/ 自定义（OpenAI 兼容）/ 关闭，模型选择或输入，自定义时显示 Base URL / API Key / 鉴权请求头 / 嵌入路径及最终请求地址预览，状态行显示当前 key 与 x/y，按钮：保存向量设置、生成向量（有未保存修改时先自动保存）、测试向量模型；下方可输入问题试检索并列出命中的知识块。⑤ **提供商预设调整**：`admin/src/Providers.tsx` 的 PRESETS 移除 OpenAI 与 Dots（保留 Workers AI、Zhipu、DeepSeek、Anthropic、Groq、Ollama）；自定义端点的「获取模型」遇到 404 时提示改用官方文档里的模型 ID。⑥ 「获取模型」对 404 的提示文案。 |
| 0.3.4 dots 模型列表调查 | 官方文档 <https://dots.ai/platform/docs>（前端 chunk 全文检索 + 无头浏览器渲染 36394 字符文本）只记录 `POST /v1/chat/completions`、`POST /v1/messages`，模型示例为 `dots3-note-prev`，没有任何 `/v1/models` 文档。实测 `GET https://note3-prev-api.askdiandian.com/v1/models` 返回 404 `gateway.route_not_found`（带/不带 api-key、x-api-key、Authorization Bearer、不同 UA/HTTP 版本/路径变体均 404）；`POST /v1/chat/completions` 用 `api-key: <key>` + `model: dots3-note-prev` 返回 200。平台后台 API `dots-platform.askdiandian.com/api/...` 需要登录 Cookie（401 请登录），不能用 ak_ Key 查询。因此「获取模型」无法列出 dots 模型，配置时需手填模型 ID `dots3-note-prev`；Base URL 需带 `/v1`（不带会打到 `/chat/completions` 返回 404）。 |
| 0.3.4 验证 | 本地：`npm run typecheck`、`npm run build`、`npm run i18n`、`npm run smoke` **75 项全过**（新增 8 项：控制台构建产物不含 OpenAI/Dots 预设且含 RAG 控件、默认 Workers AI bge-m3 状态、mock 下构建返回 400、自定义嵌入后端保存且不回传 Key、自定义端点用 Authorization: Bearer 测试并返回 dimensions、custom 模式为全部知识块生成向量、纯中文问题「枫叶之国」无关键词重叠也命中英文 Shipping 块并拿到 cosine 分数、对话在关键词不匹配时用向量结果回答、新加文本自动向量化、留空 apiKey 保持旧 Key 且自定义 authHeader 替代 Authorization）。 |
| 0.3.3 新功能 | ① **向量 RAG**：`migrations/0008_embeddings.sql` 给 `chunks` 加 `embedding`、`embedding_model`；新文件 `src/embeddings.ts`（Workers AI `@cf/baai/bge-m3`，1024 维多语言，`embedTexts`/`cosine`/`parseEmbedding`/`serializeEmbedding`/`embeddingsEnabled`，`SITEMASCOT_MOCK=1` 或无 `env.AI` 时跳过）；入库（`ingest`）时自动向量化；`src/retrieval.ts` 改为混合检索：BM25 + 向量余弦，两边都有命中用 RRF（1/(60+rank)）融合，仅向量命中时阈值 `VECTOR_MIN_SCORE=0.55`；没有向量时与旧版 BM25 完全一致。新增 `GET/POST /api/sites/:id/embeddings`（状态 / 补生成向量，每批 20 条）。知识库页新增「语义检索（RAG）」卡片（显示模型、已向量化/总数、生成向量按钮）。② **Workers AI 提供商预设**：`Providers.tsx` 的 PRESETS 第一位新增 **Cloudflare Workers AI**（`kind:'workers-ai'`，默认 `@cf/zai-org/glm-4.7-flash`，无需 URL/Key）；「获取模型」对 workers-ai 返回内置的 19 个模型（`WORKERS_AI_MODELS` 在 `src/providers.ts`）；`POST /api/providers/models` 对 workers-ai 直接返回清单。③ **自定义鉴权请求头**：`migrations/0009_provider_auth_header.sql` 加 `providers.auth_header`；`src/providers.ts` 在设置时用该请求头携带 Key、替代 `Authorization: Bearer`（Anthropic 替代 `x-api-key`）；`/providers/models` 同样使用；控制台高级设置新增「鉴权请求头」输入；新增 **Dots (dots3-note-prev)** 预设（`https://note3-prev-api.askdiandian.com/v1`、`dots3-note-prev`、`api-key` 头、caps text+image）。④ **默认文案跟随对话框语言**：`src/env.ts` 新增 `localizeDefaultTexts()` 并在 `mergeConfig()` 中调用（仍为内置默认值的标题/副标题/欢迎语/输入提示/兜底/转人工/联系按钮按当前语言替换，自定义文字不动）；`admin/src/defaultTexts.ts` + `Assistant.tsx` 显示/切换语言时同步改写默认字段。⑤ 知识库「来源」卡片右上角「+ 添加文件」按钮已删除（保留拖拽区）。⑥ Workers AI 模型返回空 content（推理模型把 token 花在 reasoning 上）时，用 `chat_template_kwargs:{enable_thinking:false}` 重试一次。 |
| 0.3.3 验证 | 本地：`npm run typecheck`、`npm run build`、`npm run i18n`、`npm run smoke` **67 项全过**（新增 9 项）。线上（zht93060@gmail.com 账号 Worker）：Workers AI 连通性测试 ok（sample "OK"）；Dots 连通性测试 ok（sample "OK"）；RAG 测试站点添加英文 Refund policy + 中文配送说明，status 显示 embedded 2/2，问「我的钱怎么退回来？」（与英文文档无关键词重叠）命中 Refund policy，回答「您可以在购买30天以内联系我们申请全额退款。请把订单号发邮件给 support@example.com，我们会在3个工作日内处理您的退款。」；「快递几天能到？」命中配送说明并正确回答。 |
| 0.3.3 dots 实测 | Dots 网关：`POST https://note3-prev-api.askdiandian.com/v1/chat/completions` + `api-key: <key>` 头 + `model: dots3-note-prev` 返回 200；`GET /v1/models` 实测返回 404（`gateway.route_not_found`，带/不带 api-key、不同 UA 都 404），所以「获取模型」对 dots 会报 404，预设已预填模型 ID，不需要获取模型；请求若带 `Authorization: Bearer` 会被拒绝（第三方文档实测），所以必须用自定义 `api-key` 头。 |
| 0.3.3 图片说明 | 挂件发图需要分配的提供商 `caps` 包含 `image`：挂件仅在 `boot.caps` 含 image 时显示相机按钮（`public/embed.js` 的 `canSeeImages`），`POST /v1/uploads` 也会 403「这位站娘还不能看图…」；真实站点「尼古猫猫」当前绑定的 Zhipu GLM-4-Flash 只有 `text`，所以看不到相机按钮。即使有视觉模型，图片也只在挂件当前面板内用 blob URL 显示，不存进 `messages`（`/v1/chat` 只保存文字，上传 30 分钟后过期、关闭面板即删），所以控制台「访客」对话记录里无法预览图片。 |
| 0.3.2 挂件修复 | ① **默认中文**：`DEFAULT_CONFIG.prompt.language` 从 `auto` 改为 `zh`，默认文案（标题/副标题/欢迎语/输入提示/兜底/转人工/联系按钮）改为中文；`public/embed.js` 增加中英双语界面字典（关闭/发送/发送图片/错误提示/页脚等），对话框界面默认中文，只有站长在控制台选 English 才切英文（`auto` 只影响回答语言）；旧站点存的英文默认文案在中文界面下自动显示中文，不需改 D1；`src/prompt.ts` 的兜底/转人工默认文案随语言切换（`DEFAULT_TEXTS`）。② **右侧间距**：挂件与页面边缘由 0 改为 16px（`.wrap` 的 `right/left:16px`，面板 `max-width:calc(100vw - 32px)`）。③ **点不动**：根因是 `.nc-host{position:fixed;z-index:2147483000}` 写在 shadow root 里匹配不到宿主元素，`.wrap` 无 z-index，被页面元素（如 newapi 的 `section.z-10`）盖住吞掉点击；改为 `:host{all:initial;position:fixed;inset:0;z-index:2147483000;pointer-events:none}` + `.wrap{...;z-index:2147483000;pointer-events:auto}`。④ 控制台「外观」和「助手设定」新增 **对话框语言**（简体中文（默认）/ English / 跟随访客语言）。 |
| 0.3.2 验证 | 云电脑无头 Chromium 实测（本地 dev Worker + 中文/英文切换）：面板标题/欢迎语/占位符/页脚全中文；`gapRight=16`；`close` 按钮真实鼠标点击后 `open:false`（0.3.1 时为页面元素截获点击）；`npm run smoke` 58 项全过（新增 4 项：默认语言 zh、中文默认文案、挂件中文字符串、16px 间距与 z-index）。 |
| 0.3.1 界面改动 | 登录页标题改为「一段代码，给你的网站轻松加入 AI 客服娘」，删除两张示例气泡卡；AI 提供商表单默认只显示名称 / Base URL / Key / 模型 ID，**温度、回答最大 token、模型能力、路由转发、模型列表** 全部折叠进「高级设置」；温度默认关闭（仅用户主动启用才发送 `temperature`）；名称为空时没有 placeholder；新增 **获取模型**（默认 `GET {base}/v1/models`，Base URL 以 `/v1`、`/v4` 结尾时用 `{base}/models`，可自定义路径）；知识库「来源」卡片新增 **添加文件** 与拖拽区（文本 / Markdown / CSV / TSV / JSON，CSV/TSV 转成 `列名: 值` 可读行）；去掉页内重复标签栏，侧边栏为唯一导航（含问题 / 用量 / 访客） |
| 0.3.1 数据 | `migrations/0007_provider_routing.sql`：`providers.temperature_enabled`（默认 0）、`providers.route_path`、`providers.models_path`；`src/schema.ts` 补列与探针已更新；`POST /api/providers/models` 新接口 |
| 新表 | `questions`（重要访客问题）、`model_usage`（模型调用用量），见 `migrations/0006_questions_usage.sql`，已同步进 `migrations/all.sql`；Worker 首次请求自动建表（`src/schema.ts` 探针已含这两张表） |
| 后端 | `src/insights.ts`：问题采集/归并/标星/已解决/删除；用量记账（成功与失败各一行、Token/耗时/模型/提供商）；访客会话列表/对话正文/删除；`/api/sites/:id/usage`、`/api/usage`、`/api/sites/:id/questions`、`/api/questions`、`/api/sites/:id/conversations`（+ `/:session` GET/DELETE）、单条问题 PATCH/DELETE |
| 采集时机 | 仅在「知识库未命中」或「触发转人工」时记问题（按归一化文本折叠，count++）；每次模型调用都记一行用量；每条消息照旧写 `messages` |
| 前端 | 客服娘标签页新增 **Questions**（标星/解决/删除/搜索/筛选）、**Usage**、**Visitors**（访客记录：会话列表 + 展开完整对话 + 来源标签 + 删除）；侧栏新增 **Usage** 总览页；Mascots 顶栏新增洞察小胶囊（待处理问题数、14 天调用数） |
| Workers AI | 修复：当前 Workers AI 模型返回 `choices[0].message.content` + `usage`（旧代码只读 `response`）——两种形状都认并记录 Token；默认模型从已下线的 `@cf/qwen/qwen2.5-7b-instruct` 换成 `@cf/zai-org/glm-4.7-flash`；`wrangler.jsonc` 默认启用免费 AI 绑定 |
| 测试 | `npm run smoke` 58 项全过（0.3 新增 11 项 + 访客记录 6 项 + 删除站点清理 1 项 + 0.3.1 提供商路由/温度/获取模型 6 项 + 0.3.2 默认中文与挂件修复 4 项）；typecheck/build/i18n 全绿 |
| 修复 | `deleteSite()` 现在同时清理 `questions`、`model_usage`、`uploads`（之前删除客服娘会留下孤儿行） |
| 部署 | ✅ 已用新 Cloudflare 令牌部署上线，线上地址 <https://site-mascot.zht93060-7b7.workers.dev>（该账号首次部署，D1 `site-mascot` 自动创建并绑定）。同时，<https://github.com/luvchippy/Site-Mascot> 的 push 通过 Cloudflare Workers Builds 自动部署到旧账号 Worker <https://site-mascot.zht93060.workers.dev>（用户真实站点 `napi.luvz.top` 通过 newapi nginx 注入使用的就是它），现同为 0.3.2 |
| 真实站点接入 | `4-4-hongkong` 上的 newapi（napi.luvz.top / napia.luvz.top / napic.luvz.top）通过 nginx `sub_filter` 注入 `/etc/nginx/snippets/site-mascot-widget.conf`：先设 `window.siteMascot.endpoint=https://site-mascot.zht93060.workers.dev`（否则挂件默认打同源 `/v1/chat`，会被 newapi 的 API 网关接走），再加载 `/e/pk_q5ye9PWQtQ8DCoZY.js`；备份在 `/root/nginx-backup-20261224-sitemascot/`。该站点「尼古猫猫」知识库为空，因此回答为兜底语 |
| 线上验证 | 通过云电脑访问线上 Worker 跑通：Workers AI 回答 + 出处、usage 记账、问题采集（"What is your refund policy?"）、控制台 Questions/Usage/Visitors 页面截图确认；挂件在 `/preview` 页实际提问并收到带来源标签的回答，且新对话进入访客记录 |
| 凭证 | `ADMIN_PASSWORD` 已作为 Worker Secret 写到线上；令牌与密码只在会话环境出现，仓库中已脱敏，**不提交** |

---

# 以下为 0.2 会话的交接（历史）



> 生成时间：2026-12-23
> 仓库：`D:\code\dsh\program\Site-Mascot`（**所有提交都在本地，未推送远程**）
> 线上：<https://site-mascot.zht93060.workers.dev>（Worker）/ <https://luvchippy.github.io/Site-Mascot/>（介绍页）

---

## 0. 先读这一段（本会话结束时的状态）

| 项目 | 状态 |
|---|---|
| 本地仓库 HEAD | `df4040a fix(providers): a local runtime may run without an API key` |
| 远程 `origin` | 已被改成 **本地路径**（`D:\code\dsh\program\Site-Mascot`），不再是 GitHub，防止误推 |
| 本地 vs GitHub | 本地领先远程 **2 个提交**（`c386a7b`、`df4040a`） |
| CI | GitHub 最新跑的 `c386a7b` 的 ci + pages 构建都 success |
| 线上 Worker | 版本 **0.2.0**，bundle `index-Bz9FwWiX.js`，**尚未包含最后两个本地提交** |
| Cloudflare 令牌 | **已彻底吊销**（见第 6 节）。新会话需要重新提供 |
| 线上管理员密码 | `<已脱敏，见 Worker Secret ADMIN_PASSWORD>`（用户名 `admin`） |
| 线上 D1 | `site-mascot` / `d0252545-1601-4138-bb8a-e3a60caabf06`，已含 `uploads` 表与 `providers.caps` 列 |

**恢复远程的正确做法**（新会话需要推送时）：

```powershell
cd D:\code\dsh\program\Site-Mascot
git remote set-url origin git@github.com:luvchippy/Site-Mascot.git
git log origin/main..main          # 先看清差异
git push origin main
```

---

## 1. 本会话做了什么（按主题）

### 1.1 修复「重绑 D1 后控制台报错」
- 根因：D1 被重新绑定到一个**旧 schema 的库**（有表但缺 `providers` 表 / `sites.provider_id` 列）。
- 方案：`src/schema.ts` 改成「探针 + 建表 + 补列」自愈：
  - 一个轻量 `PROBE_SQL` 判断表/列是否齐全（每 isolate 一次）；
  - 不齐就跑 `migrations/all.sql`（全部 `IF NOT EXISTS`）；
  - 再按 `COLUMN_PATCHES` 给旧库补列（`sites.provider_id`、`providers.caps`）。
- 已用「旧 schema 库」实测：首个请求自动补齐，`/api/sites`、`/api/providers` 全部 200。

### 1.2 零配置部署（D1 自动创建 + 绑定 + ADMIN_USER）
- `scripts/setup-cloudflare.mjs`：
  - 有 `CLOUDFLARE_API_TOKEN` → 走 REST API 建库、写回 `database_id`、跑 `all.sql`；
  - 没有 token 但 `wrangler login` 过 → 走 CLI（`wrangler d1 list --json` / `d1 create`）；
  - 都没有 → 安静跳过（CI 加 `quietCi` 分支），交给 Wrangler 4.45+ 自动创建，**绝不让构建失败**。
- 挂在 `package.json` 的 `prebuild`，所以 Git 构建里 `npx wrangler deploy` 之前库已就绪。
- `wrangler.jsonc`：不带 `database_id`、`keep_vars: true`、`vars.ADMIN_USER=admin`。
- **已知坑**：Workers Builds 的构建令牌默认只有 Workers/KV/R2 权限，**不含 D1**。全新账号要纯 Git 构建自动建库，需给构建令牌补 `D1: Edit`；否则手动建一次库并绑成 `DB`（表结构 Worker 自己建）。README/docs 已写。

### 1.3 首次访问流程
- `/app/` 首次访问：**30 秒欢迎页**（`admin/src/FirstRun.tsx`，localStorage 标记，可跳过）→ **部署自检页**（`Setup.tsx`，四项检查 + 两条设置路径 + 5 秒轮询）→ **登录页** → **控制台**。
- `/api/setup` 打不通时不再落到登录页，而是显示「Worker 没有响应 + 重试」。

### 1.4 控制台 UI
- 去掉 1560px 硬上限（2K 屏不再右侧大片空白）；
- 修掉「隐式 grid 单列被长代码行撑破」——手机/窄屏不再横向溢出；卡片 `min-width: 0`；
- 宽屏（≥1500px）客服娘列表变卡片网格；登录页加页脚 + ≥1600px 整体放大；
- 去掉页头重复的主题开关；手机端顶部补「退出登录」；
- 客服娘状态胶囊：无提供商时显示「还缺模型」而不是「运行中」；
- 新增「接下来做什么」卡片（喂知识 / 挑模型 / 贴代码，直达对应标签页）。

### 1.5 多语言（重点）
- docs 站：GitHub 前置条件、首次访问说明、`Live demo` 自指链接改指向 `#shots`。
- 控制台：7 个标签页 + 列表页 + 详情页头 **96 条文案、66 条新词条**全部走 `t()`（placeholder / toast / confirm / 空态 / 选项 / tooltip）。
- `admin/src/api.ts`：后端错误优先显示 `messageZh` / `errorZh`（中文界面不再冒英文报错）。
- 刻意保留英文：shell 命令、URL、代码片段、模型 ID、产品名、`Base URL` / `API Key` 等字段名（说明文字已翻）。

### 1.6 提供商 / 自定义端点
- 三种线上协议 + Workers AI 绑定：`openai`（`POST {base}/chat/completions`）、`anthropic`（`POST {base}/messages`，`x-api-key` + `anthropic-version: 2023-06-01`）、`responses`（`POST {base}/responses`，`instructions` + `input`）。分发在 `src/providers.ts`。
- 自定义端点：Base URL 与模型 ID **默认留空**（不再预填智谱参数），表单实时显示最终请求路径。
- 能力声明：`providers.caps`（CSV，`text` / `image`），`text` 锁定必选。
- **本地运行时可不填 Key**（最后一条提交）：Base URL 指向 `localhost` / `127.0.0.1` / 私有网段时 Key 可空；其它端点仍必填，返回双语提示。
- 预设：智谱 / DeepSeek / OpenAI / Anthropic / Groq / Ollama（附 Key 页面链接）。

### 1.7 访客看图（vision）
- `migrations/0005_uploads.sql`：`uploads` 表（base64 `data`、`expires_at`）。
- **存储选型：D1，不用 R2 / KV**。理由：R2 要按账号开通（绑卡）会破坏一键部署；KV 不适合二进制且逐行 TTL 不便。行大小由 Worker 限制在 ~450 KB 原图。
- 生命周期：访客关面板 → 挂件调 `POST /v1/uploads/clear` 立即删；没删也 30 分钟后被扫掉；**永不进知识库**。
- 接口：`POST /v1/uploads`（只有分配了「图像」能力的提供商才放行）、`POST /v1/uploads/clear`、`/v1/chat` 最后一轮可带 `imageId`。
- 各协议报文体：`image_url`（openai）/ `image + source.base64`（anthropic）/ `input_image`（responses）；Workers AI 绑定明确报「这里只支持文本」。
- 挂件：相机按钮（仅当模型声明 vision）、前端压缩 + 450KB 守卫、预览条、关闭时释放 blob URL。
- 已用本地 mock 验证：图片真的以数组形式发出、`clear` 后回落为纯文本。

---

## 2. 提交清单

```
df4040a fix(providers): a local runtime may run without an API key   <- 未推送、未上线
c386a7b chore: drop one-off scripts from the rename and retrieval debugging
35709ef feat: visitor pictures (vision), full console i18n, honest capability UI
c10306e feat(providers): three wire formats + declared capabilities
2eda897 docs(landing): the Live demo link pointed at the page it was on
76b9eb1 polish(desktop): mascot list becomes a card grid on wide screens
b81616c polish(login): widen the form column to match the card on 2K screens
1e5fa8d polish(desktop): balanced sign-in page, decluttered headers, next-step CTA
0fd34e3 feat(console): "what to do next" strip on the mascots page
7dd2041 fix(login): mobile paste + reveal toggle, wider stage on big screens
3700498 fix(a11y): dark-theme primary buttons use ink text
a12f06b feat: 0.2 - zero-touch D1, first-run wizard, responsive console
```

---

## 3. 常用命令

```bash
npm i
npm run dev            # wrangler dev --local，读 .dev.vars（ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1）
npm run smoke          # 本地端到端 30 项（需 dev 在跑，默认 http://127.0.0.1:8787）
npm run typecheck      # gen-schema + tsc（root + admin）
npm run build          # gen-schema + vite -> public/app/
npm run deploy         # build（prebuild 会先跑 setup 脚本）-> wrangler deploy
npm run schema         # 只重新生成 src/schema.generated.ts
npm run i18n           # docs 翻译完整性校验
```

注意：`typecheck` / `build` 会跑 `scripts/gen-schema.mjs`，从 `migrations/all.sql` 重写 `src/schema.generated.ts`。

---

## 4. 关键文件地图

| 路径 | 作用 |
|---|---|
| `src/index.ts` | Worker 入口、`/app/` 重定向、错误兜底 |
| `src/schema.ts` | 自愈建表 + 补列（`COLUMN_PATCHES`、`PROBE_SQL`） |
| `src/providers.ts` | 各协议分发、图片报文组装、本地端点免 Key |
| `src/chat.ts` | `resolveModel`（把 provider 的 kind/caps 传下去） |
| `src/routes/public.ts` | `/v1/chat`、`/v1/uploads`、`/v1/uploads/clear` |
| `src/routes/admin.ts` | 登录、sites、providers（含 caps / Key 校验） |
| `src/routes/embed.ts` | `/e/<key>.js`（把 caps 注入 bootstrap） |
| `admin/src/{FirstRun,Setup,Login,App}.tsx` | 首次访问四屏流程 |
| `admin/src/Providers.tsx` | 预设、协议、能力、Key 可空 |
| `admin/src/styles.css` | 响应式断点（900 / 1240 / 1500 / 1600） |
| `public/embed.js` | 挂件（含相机按钮、上传、清理） |
| `scripts/setup-cloudflare.mjs` | 零配置建库/绑定/建表 |
| `migrations/*.sql` + `all.sql` | 表结构唯一真源 |

---

## 5. 待办 / 下一步建议（按优先级）

1. **发布最后两个提交**：`c386a7b`（删脚本）和 `df4040a`（本地端点免 Key）。推送后 Cloudflare git 构建会自动上线；也可用新令牌 `wrangler deploy`。
2. **手机端粘贴问题**：用户手机上长按密码框没有粘贴入口（自己用手机端 dsh 排查）。已加「粘贴」按钮 + 眼睛开关 + `user-select: text`，但未在真机验收。
3. **图像输入的下一步**：目前能「看一张图」，但没做多图、没做图片进知识库、挂件端只做了大小限制没做裁剪缩放。要升级存储到 R2，替换 `src/db.ts` 里 `purgeUploads/saveUpload/getUpload/clearUploads` 即可。
4. **其余语言 README**（ja/ko/es/de/pt-BR）还没同步「Git 构建路线」「首次访问流程」「看图」三节。
5. **Workers Builds 的 D1 权限**：在全新测试账号上实测「一键按钮 / 纯 Git 构建」能否自动建库（需要 D1: Edit）。
6. 云端 UI 验收：新会话里要做浏览器验证请用 instabox 云机器（见 `instabox-cloud-pc` skill），**不要碰本机 Chrome**。
7. 线上测试数据：`Demo mascot` 与 `Dots (test)` 已删除；线上 `Zhipu GLM-4-Flash` 提供商是用户自己建的，保留。

---

## 6. 安全 / 凭证处理记录

- 本轮结束时对 Cloudflare 令牌 `<旧令牌前缀，已吊销>` 执行了**吊销**：
  - 先删了 `5d4928a9…`（名为 `1`），但同一串令牌仍可用；
  - 再删了 `f923d5b1…`（名为 `sitemascot`），之后所有 Cloudflare API 调用返回 **401 / 403**，令牌彻底失效。
- 仓库与工作区**没有任何令牌留存**（`git grep cfat_` 为空）。
- 其它在账号里的令牌（`gcp`、`imgbed`、`openchatcut`）**未触碰**。
- 本会话产生的临时文件（下载的 bundle、mock 服务、JSON 请求体、commit message 临时文件、Chrome 临时 profile、`legacy-state` 本地 D1、审核报告等共 53 项）已从 `D:\code\dsh\cloud` 删除。
- 线上管理员密码：`<已脱敏，见 Worker Secret ADMIN_PASSWORD>`。换机器就用 `wrangler secret put ADMIN_PASSWORD` 或控制台改。

---

## 7. 给下一个会话的开场建议

```
继续开发 D:\code\dsh\program\Site-Mascot（本地仓库，origin 已指向本地路径，需要推送时先改回 GitHub）。
上一轮结束状态见仓库根目录 HANDOFF.md：
- HEAD df4040a，本地领先 GitHub 两个提交（c386a7b、df4040a），线上 Worker 还未包含；
- 线上管理密码 <已脱敏，见 Worker Secret ADMIN_PASSWORD>，D1 = d0252545-1601-4138-bb8a-e3a60caabf06；
- CF 令牌已吊销，需要我重新提供；
- 待办：发布、手机端粘贴真机验证、多图/图片进知识库、其余语言 README、Workers Builds 的 D1 权限实测。
先跑 npm run typecheck && npm run smoke 确认基线，再决定发布方式。
```
