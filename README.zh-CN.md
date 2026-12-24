<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - 给你网站配一位客服娘" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
  <img alt="license" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="runtime" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="runtime deps" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="deploy" src="https://img.shields.io/badge/deploy-one%20click-4f46e5?style=flat-square" />
</p>

<p align="center">
  <a href="README.md"><img alt="English" src="https://img.shields.io/badge/English-111?style=flat-square" /></a>
  <a href="README.zh-CN.md"><img alt="简体中文" src="https://img.shields.io/badge/简体中文-dc2626?style=flat-square" /></a>
  <a href="README.ja.md"><img alt="日本語" src="https://img.shields.io/badge/日本語-111?style=flat-square" /></a>
  <a href="README.ko.md"><img alt="한국어" src="https://img.shields.io/badge/한국어-111?style=flat-square" /></a>
  <a href="README.es.md"><img alt="Español" src="https://img.shields.io/badge/Español-111?style=flat-square" /></a>
  <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-111?style=flat-square" /></a>
  <a href="README.pt-BR.md"><img alt="Português" src="https://img.shields.io/badge/Português-111?style=flat-square" /></a>
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/luvchippy/Site-Mascot"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare" height="40" /></a>
  &nbsp;
  <a href="https://luvchippy.github.io/Site-Mascot/"><img alt="线上介绍页" src="https://img.shields.io/badge/🌐_线上介绍页-luvchippy.github.io%2FSite--Mascot-4ee0c1?style=for-the-badge" height="30" /></a>
  <a href="https://site-mascot.zht93060.workers.dev/app/"><img alt="线上控制台" src="https://img.shields.io/badge/🖥️_线上控制台-site--mascot.workers.dev-4f46e5?style=for-the-badge" height="30" /></a>
</p>

**给任何网站加一位会讲解、会接待、会答疑的 AI 站娘——一个 LLM Key、一个 Cloudflare Worker、没有月费。**
Site-Mascot 把一个「半隐身」的 AI 客服娘挂在网站角落：她只用你指定的页面回答，会标注来源，需要真人时马上推
Telegram 给你。她是角色，不是聊天气泡——名字、头像、配色、语气、行为全归你。

一个 Cloudflare Worker，一个你自己的 D1 数据库，想放几位站娘、几个站点、几个 AI 提供商都行。没有向量库、没有队列、
没有订阅。

```
你的站点  ──<script src="/e/pk_….js">──►  Worker  ──►  D1（站娘、页面、FAQ、提供商、消息）
                                             │
                                             ├──► BM25 检索（Worker 内 JS）→ 带来源引用
                                             ├──► Workers AI 或任意 OpenAI 兼容模型
                                             └──► 交接时推送到 Telegram / webhook / 邮箱
```

- 线上介绍页：<https://luvchippy.github.io/Site-Mascot/>（301 跳到 `github.923577.xyz`，正常）
- 线上控制台：<https://site-mascot.zht93060.workers.dev/app/>
- 部署文档：<https://luvchippy.github.io/Site-Mascot/docs/>

---

## 30 秒部署

### 一键部署

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/luvchippy/Site-Mascot)

按钮会 fork 仓库到你自己的 GitHub 账号、连接一个 Cloudflare 账号、自动创建名为 `site-mascot` 的 D1、构建并部署
Worker，然后提示你填写 `ADMIN_PASSWORD`——系统里唯一必须由你设置的凭证。其它什么都不用配。

> **这条路需要一个 GitHub 账号。** 按钮背后就是 fork 仓库：不用命令行、不用本地安装，但 GitHub 登录躲不掉。
> fork 之后的所有操作都在 Cloudflare 控制台里完成。

### 或者三条命令

```bash
git clone https://github.com/luvchippy/Site-Mascot
cd Site-Mascot
npm i
npx wrangler login                 # 只做一次；如果你导出了 CLOUDFLARE_API_TOKEN 可跳过
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```

- **D1 会自动创建。** `npm run deploy` 会执行 `scripts/setup-cloudflare.mjs`：查找或创建 `site-mascot` 数据库、把
  `database_id` 写回 `wrangler.jsonc`、执行 `migrations/all.sql`、确认 `ADMIN_USER=admin`。仓库里**刻意不带**
  `database_id`，因为它是账号相关的，部署时才会写进去。
- **没有 API Token 也没关系。** 仓库里没有 `database_id` 时，Wrangler 4.45+ 会在部署时自动创建并绑定 D1。
- **建表也是自动的。** 就算数据库是空的，Worker 首次请求也会自动建好所有表（`src/schema.ts` +
  `migrations/all.sql`）。**永远不需要手动执行 SQL。**
- **`ADMIN_USER=admin`** 已经写在 `wrangler.jsonc` 的 `vars` 里。

`npm run deploy` 等价于 `npm run build && wrangler deploy`——`prebuild` 钩子会先跑
`scripts/setup-cloudflare.mjs`，所以在 Wrangler 去找数据库之前，它已经被创建好了。

### 访客可以给她看图

给站娘分配一个声明了 **图像** 能力的提供商（Claude、GPT-4o/4.1，或任意视觉模型），挂件里就会多出一个相机按钮。
访客发一张截图问「这个报错是怎么回事？」，她会把**页面内容 + 这张图**一起看，再回答。

存储上刻意选了最省事的路子：图片以 base64 存在 **D1** 里（挂件会先把图压到 ~450 KB 以内），
**会话关闭就删除**，最迟 30 分钟后也会被扫掉。不用开通 R2、不用建 KV、不用多绑任何东西——
一键部署就该是一键部署。哪天真的不够用（大图、长保留），再换 R2：把 `src/db.ts` 里那几个
upload 辅助函数换成 R2 调用即可。

### 或者在 Cloudflare 控制台里连仓库（Workers Builds）

如果你更想「推到 GitHub，让 Cloudflare 构建」，在 **Workers & Pages → Create → Connect to Git** 里连上仓库，然后填：

| 配置项 | 值 |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

之后每次推送到这个分支都会自动构建并部署。D1 由构建步骤创建（`scripts/setup-cloudflare.mjs`，用的是本次构建的
`CLOUDFLARE_API_TOKEN`）；如果构建令牌没有建库权限，则交给 Wrangler 自己的自动创建。

> **有一个权限要确认。** Workers Builds 的令牌默认只带 Workers / KV / R2 权限，**不含 D1**。如果第一次构建卡在数据库
> 绑定上报错：要么去构建配置的 API Token 里补上 **D1: Edit**；要么手动建一次库（控制台 → Storage & Databases →
> D1 → Create → `site-mascot`，再到 Workers → 这个 Worker → Settings → Bindings 里把 D1 绑成 `DB`）后重新部署。
> 表结构由 Worker 自己建，两条路都不用你跑 SQL。

---

## 部署之后会发生什么

1. 打开 `https://<你的-worker>.workers.dev/`。根路径会 302 跳到 `/app/`。
2. **欢迎页。** 第一次访问 `/app/` 会看到 30 秒介绍：她能做什么、让她开口的三步。看过一次（或点「跳过介绍」）
   就不再出现。
3. **部署自检。** 只要还没设 `ADMIN_PASSWORD`，`/app/` 会显示一张中英双语「部署自检 / Deployment check」页，列出
   四项状态：**D1 database**、**Database schema**、**ADMIN_USER**、**ADMIN_PASSWORD**，并给出两种设置密码的方式
   （Cloudflare 控制台 → *Variables and Secrets*，或 `npx wrangler secret put ADMIN_PASSWORD`）。它每 5 秒自动检查，
   一旦检测到密码就自动进入登录页。
4. **登录。** 用户名 `admin`，密码就是刚才设的那个。
5. **建一位站娘。** 名字、头像、主色、允许来源；稍后复制她的一行嵌入代码。
6. **加一个 AI 提供商。** 在控制台 **AI providers** 里选一个预设、粘 Key 就行。模型 Key **不是** Worker 变量，
   存在你的 D1 里，改模型不用重新部署。
7. **喂知识。** 抓一个网址、贴文本、或者写 FAQ。
8. **贴一行代码**到你的站点：

   ```html
   <script src="https://<你的-worker>.workers.dev/e/pk_xxxxxxxx.js" async></script>
   ```

介绍页在 `/welcome`；`/` 永远进控制台。

---

## 为什么不是又一个 chatbot

| | Site-Mascot | 托管型客服机器人 |
|---|---|---|
| 月费 | **免费额度内 $0** | $19 – $99 |
| 知识库在哪 | **你自己的 D1 数据库** | 他们云上 |
| 回答方式 | **从你的页面检索，带来源引用** | 一次性提示词，无出处 |
| 人设 | **每位站娘独立：名字、头像、配色、语气、规则** | 通常只有一副嘴脸 |
| 语言 | **跟随访客语言，中英混排检索** | 常常英文优先 |
| 站点 | **多站娘、多来源、一个 Worker** | 按席位收费 |
| 交接 | **Telegram / webhook / 邮件（Resend），都是你的** | 他们支持的集成清单 |
| 数据 | **控制台里看得见，也在你自己的 D1 里** | 他们的仪表盘 |
| 能不能逐行读 | **能，MIT** | 不能 |

展开说：

- **是知识检索，不是感觉。** 页面被抓取、切块，在 Worker 里用 BM25 排序，取前几块塞进固定的提示词预算；回包带
  `sources[]`，挂件据此显示答案出处。检索为空就强制「我不知道」——绝不逼模型猜。
- **来源引用。** `sources[]` 同时出现在 `/v1/chat` 响应和挂件界面里。
- **天生双语。** 中文按「单字 + 二元组」索引，英文整词加轻量词干，问「return」也能撞上「Returns」；站娘用访客的
  语言回答，除非你固定一种。
- **多站娘、多站点。** 每位有独立的允许来源和嵌入 key；一个 Worker、一个 D1 全部伺候。
- **能落地的交接。** 退款、法律、「我要人工」：跳过模型，亮出你的联系方式，推 Telegram、webhook、Resend 邮件，
  同一会话只提醒一次。
- **数据归你。** 站娘、索引页、FAQ、提供商、用量都在你的 D1 里，控制台里能看；想看原始行就开 Cloudflare 的 D1
  控制台。
- **没有月费。** Workers、D1、Workers AI 都有免费额度；超了 Workers Paid 是 $5/月。
- **MIT。** fork、自托管、逐行读都行。

---

## 截图

| 站娘——卡片式层级 | AI 提供商 |
|---|---|
| ![站娘列表](docs/console-mascots.png) | ![提供商](docs/console-providers.png) |

| 深色模式 | 挂件实装效果 |
|---|---|
| ![深色](docs/console-mascots-dark.png) | ![挂件](docs/widget-open.png) |

---

## 你会得到什么

- **多个站娘、多个站点。** 每位有自己的名字、头像、主色、语气、允许来源和一行嵌入代码。控制台就是一叠卡片：
  站娘 → 站点 → 大脑 → 代码片段。
- **提供商是一份列表，不是一个输入框。** Workers AI 和任意 OpenAI 兼容端点（智谱 GLM、DeepSeek、OpenAI、
  Groq、OpenRouter、本地 Ollama）并存，每位站娘挑一个用。一个 key 可以伺候好几位。
- **她只被允许用你给的知识。** 给一个网址（跟一层同站链接）、贴文本、或写 FAQ。全部切块进 D1，用 BM25 排序——
  没有向量数据库、每次查询零成本。绑定了 Workers AI 时会额外用 `@cf/baai/bge-m3` 生成向量，对话时混合 BM25 + 余弦相似度检索（RRF）。
- **中英混排分词。** 中文按「单字 + 二元组」索引，英文整词加轻量词干。
- **半个身子藏在边缘。** 平时露一半，鼠标移上去滑出来。左右、尺寸、距底、主色、头像、动效、面板宽度、圆角、
  提示音、未读红点，全是配置，不用重新构建。
- **跟随站点背景的深浅色。** `auto` 会采样宿主页面背景亮度，深色面板不会落到白站上（反过来也不会）。
- **一个真正的控制台** `/app`：深浅色 + 中英双语（🌏 切换），密码门禁走 Worker Secret。宽屏铺满，手机上是顶部
  横向导航 + 首次使用的 hero 引导卡。
- **首次使用引导。** 空控制台里有一张 hero 卡，按「提供商 → 站娘 → 知识 → 嵌入」带你走一遍。
- **能落地的交接。** 退款、法律、「我要人工」这类问题直接跳过模型，亮出你的联系方式，同时推一条到 Telegram、
  webhook 或邮箱，同一会话只提醒一次。
- **插件化。** `POST /v1/chat`（Bearer key）+ `siteMascot.open/ask/close` + `sitemascot:*` 事件。

### 0.3 —— 值得看的问题，以及模型到底花了多少

新增两个控制台标签页（外加一个工作区的**用量**页），把「活着的客服娘」变成可运营的资产：

- **问题。** 每一条*知识库没命中*或*触发转人工*的对话都会写入 `questions` 表，按归一化文本分组并累计次数。
  打开某位客服娘的**问题**标签页，可以标星、标为已解决、删除或搜索——这就是回头补 FAQ / 知识库的清单。
- **用量。** 每次模型调用写一行 `model_usage`：Token 数（提供商回报，mock 为估算）、耗时、成功/失败、模型与
  提供商。客服娘的**用量**标签页和侧栏的**用量**总览页，把近 14 天按天、按模型、按提供商拆开看。
- **访客记录。** 每次访客对话都存在 `messages` 表里，并在客服娘的**访客**标签页按时间倒序列出；点开是完整对话记录（含每条回答引用的来源），可单条删除。
- **提供商表单。** 默认只显示名称、Base URL、Key 和模型 ID。**获取模型** 会请求端点的模型列表（`GET {base}/v1/models`，Base URL 已以 `/v1`、`/v4` 结尾时用 `{base}/models`）供点选。其它项——可选温度（默认关闭，很多推理模型不接受）、回答最大 token 数、图像能力、自定义对话路径（「路由转发」）和自定义模型列表路径——都折叠在 **高级设置** 里。
- **知识库文件。** 「来源」卡片提供拖拽区（点击也可选文件）：可以选择或拖入文本、Markdown、JSON、CSV/TSV 文件；CSV/TSV 的每一行会被整理成 `列名: 值` 的可读句子再入库。
- **默认中文。** 新客服娘默认用简体中文回答，整个挂件对话框（标题、欢迎语、输入提示、按钮、错误提示、页脚）都是中文。控制台的**外观**和**助手设定**里都有**对话框语言**选项，可以切换为 English 或跟随访客语言。旧站点里存的英文默认文案会自动按中文显示，不需要改 D1。
- **挂件层级与间距。** 挂件宿主元素现在带最高层级的层叠上下文（`z-index:2147483000`），页面元素不会再盖住面板、吞掉点击；对话框与页面边缘保持 16px 间距。
- **唯一导航。** 侧边栏是唯一的导航入口：助手设定、问题、用量、访客、外观、知识库、常见问答、模型、嵌入代码、API 与插件——页内重复的标签栏已移除。
- **语义检索（RAG）。** 添加文档时每块都会自动生成向量（爬取的网站页面、上传的文件、粘贴的文本都一样）；对话时 BM25 与余弦相似度用 RRF 融合排序，中文问题能命中英文页面、同义说法也能找到。向量存在 D1（`chunks.embedding`，`migrations/0008_embeddings.sql`）——不需要向量数据库。向量嵌入后端可按客服娘配置（`migrations/0010_embedding_configs.sql`）：默认 **Workers AI（免费）** 的 `@cf/baai/bge-m3`，也可以填自己的 OpenAI 兼容 `/v1/embeddings` 接口（Base URL、模型 ID、Key、鉴权请求头、路径）。知识库页显示「已向量化 / 总数」，可保存/测试嵌入后端、为旧文档生成向量，还能不花模型 Token 地试一次混合检索；没有可用后端时自动退回 BM25。
- **Workers AI 提供商预设。** 「添加提供商」第一位就是 **Cloudflare Workers AI**，不需要 URL 和 Key。点 **获取模型** 会列出内置的 19 个 Workers AI 对话模型（默认 `@cf/zai-org/glm-4.7-flash`）。推理模型把 token 全花在思考上、返回空答案时，会自动关掉思考重试一次。
- **自定义鉴权请求头。** 高级设置里有 **鉴权请求头**，给不走 `Authorization: Bearer` 的网关用（例如填 `api-key`）。OpenAI 和 Dots 不再作为预设：用 **其它 / 自定义端点** 添加。Dots 的配置是 Base URL `https://note3-prev-api.askdiandian.com/v1`、模型 ID `dots3-note-prev`、鉴权请求头 `api-key`（该网关没有公开的模型列表接口，详见 `HANDOFF.md`）。
- **默认文案跟随对话框语言。** 助手设定表单在对话框语言为简体中文时显示中文默认文案（English 时显示英文），切换语言会立即改写仍为默认值的字段，站长自定义过的文字不受影响。
- 不需要后台任务，也不需要额外绑定：两张表都在 `migrations/all.sql` 里，Worker 首次请求自动建表，和别的表一样。

---

## 绑定与变量

| 名称 | 类型 | 从哪来 | 用途 |
|---|---|---|---|
| `DB` | D1 binding | `npm run deploy` / Wrangler 4.45+ 自动创建；id 写进 `wrangler.jsonc` | 站娘、页面、FAQ、提供商、消息、用量 |
| `ASSETS` | 静态资源 binding | `wrangler.jsonc` → `assets` | 介绍页、控制台、`embed.js` |
| `AI` | Workers AI binding，可选 | `wrangler.jsonc` 默认已启用 | 免费日额度、无需 key |
| `ADMIN_USER` | 普通变量 | `wrangler.jsonc` → `vars`，默认已是 `admin` | 控制台登录名 |
| `ADMIN_PASSWORD` | **Secret（必须）** | `npx wrangler secret put ADMIN_PASSWORD`，或控制台 Variables and Secrets | 唯一必须自己设的凭证 |
| `SESSION_SECRET` | Secret，可选 | `npx wrangler secret put SESSION_SECRET` | 换密码时不让所有会话失效；不填回退用 `ADMIN_PASSWORD` |

模型 Key **不是** Worker 变量：登录后在控制台 **AI providers** 里填，存在 D1，公开响应一律剥离，永不下发浏览器。

### 模型提供商

| 类型 | 控制台里怎么填 | 说明 |
|---|---|---|
| **Workers AI** | `@cf/…` 模型 id，例如 `@cf/zai-org/glm-4.7-flash` | 走 `ai` 绑定（默认已启用）；每天免费额度，不需要 key |
| **OpenAI 兼容** | base URL + key + model | 智谱 `https://open.bigmodel.cn/api/paas/v4`（`glm-4-flash` 有 key 就免费）、DeepSeek、OpenAI、Groq、OpenRouter、本地 Ollama |

第一次用大模型 Key？先用智谱 `glm-4-flash`（有 key 免费），或者 Workers AI（免费额度、连 key 都不用）。

---

## 一次提问是怎么被回答的

1. 挂件把最近 12 轮对话用站点公钥 POST 到 `/v1/chat`。
2. Worker 先按这位站娘的白名单校验 `Origin`，再在 D1 里累加该访客当天的次数。
3. 检索：查询词先用 SQL 在 `lower(body)` 上 `LIKE` 粗筛，再在 JS 里做 BM25 精排，取前 6 块塞进 6 kB 上下文预算。
4. 拼提示词：内置规则 → 你的附加指令 → 人工联系方式 → FAQ 条目 → 原文片段。
5. 由这位站娘绑定的提供商作答。检索为空就把回答压回兜底话术，挂件同时显示交接卡片。
6. 两条消息写进 D1（`messages`），返回里带 `sources[]` 与 `handoff` 标记。
7. 发生交接（或提供商报错）时触发通知扇出：Telegram、webhook、邮件，三个都可不填，同一会话去重。

接地规则不是提示词里的建议，而是结构本身：上下文为空就等于「我不知道」，绝不猜。

---

## 配置

每位站娘一整列 JSON，全部在控制台里改。默认值见 [`src/env.ts`](src/env.ts)。

| 分组 | 字段 |
|---|---|
| `brand` | `name`、`avatar`（emoji 或图片 URL）、`accent`、`theme`（`auto` / `light` / `dark`） |
| `launcher` | `side`、`bottom`、`size`、`peek`、`animation`（`slide` / `scale` / `fade`）、`speed` |
| `panel` | `width`、`radius`、`title`、`subtitle`、`greeting`、`placeholder`、`sound`、`notify`、`sources`、`autoOpen`、`autoOpenDelay` |
| `prompt` | `system`（附加指令）、`tone`、`language`、`fallback`、`handoff` |
| `contact` | `email`、`url`、`label` |
| `model` | 内联兜底模型：`provider`、`baseUrl`、`apiKey`、`model`、`temperature`、`maxTokens`（没绑定共享提供商时使用） |
| `notify` | `enabled`、`onHandoff`、`onError`、`webhook`、`telegramToken`、`telegramChat`、`emailTo`、`emailFrom`、`resendKey`、`windowMinutes` |
| `limits` | `perIpPerDay`、`maxInputChars` |

### 单页覆盖

一个 Worker 能服务多种长相。脚本加载前写在 `window.siteMascot` 上的值，优先级高于已保存配置：

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## 通知

打开 **Assistant → Ping me**。什么都不填也能用，只挑你真正在用的渠道。

| 渠道 | 你需要准备 | 说明 |
|---|---|---|
| **Telegram** | [@BotFather](https://t.me/BotFather) 的 bot token + 你的 chat id | 免费、即时、手机能收 |
| **Webhook** | 任意 URL | JSON `POST`，同时带 `text`（Slack）和 `content`（Discord） |
| **邮件** | [Resend](https://resend.com) API key + 已验证发件地址 | Workers 不能直接发信；免费额度 3000 封/月 |

两个触发条件都能单独关：**交接时**和**模型报错时**。`windowMinutes`（默认 10）让同一会话在窗口内只提醒一次。

```json
{
  "type": "handoff",
  "site": { "id": "s_…", "name": "Acme Studio" },
  "question": "订单 1234 我要退款",
  "answer": "…",
  "session": "s_ab12cd34",
  "origin": "https://acme.com",
  "reason": "handoff",
  "text": "🎀 Acme Studio - a visitor needs you …",
  "content": "🎀 Acme Studio - a visitor needs you …",
  "at": "2026-12-03T00:15:02.000Z"
}
```

---

## API

### `POST /v1/chat`

```bash
curl https://site-mascot.you.workers.dev/v1/chat \
  -H 'content-type: application/json' \
  -H 'authorization: Bearer sm_xxxxxxxxxxxx' \
  -d '{"messages":[{"role":"user","content":"你们发货到加拿大吗？"}]}'
```

```json
{
  "reply": "发的，5 到 7 个工作日，带物流单号。",
  "model": "@cf/zai-org/glm-4.7-flash",
  "provider": "workers-ai",
  "sources": [{ "title": "配送与退货", "score": 4.12 }],
  "handoff": false,
  "session": "s_ab12cd34"
}
```

- 不带 Bearer key 时，浏览器里改传 `{"key":"pk_…","messages":[…]}`，此时受 `Origin` 白名单约束。
- API key 在 **API & plugins** 里创建，库里只存 SHA-256，按访客按天限流。
- 出错统一是 JSON：`{"error":"…"}`，状态码 400 / 401 / 403 / 429 / 503。

### `GET /v1/site/:key` —— 公开配置（凭证已剥离）

### `GET /api/setup` —— 部署自检

无需鉴权，不含任何密钥。控制台启动时先调它，据此决定显示「部署自检页」还是登录页。返回结构：

```json
{
  "ready": false,
  "database": true,
  "schema": true,
  "adminUser": "admin",
  "missing": ["ADMIN_PASSWORD"],
  "docs": "https://luvchippy.github.io/Site-Mascot/docs/",
  "consolePath": "/app/"
}
```

`missing` 目前只会出现 `ADMIN_PASSWORD`。这个响应里没有逐项变量明细。

### `GET /v1/health` —— `{"ok":true,"name":"Site-Mascot","version":"0.3.4","database":true,"ai":true}`

### 挂件运行时

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('你们几点开门？');
SiteMascot.reset();
SiteMascot.config();
```

`window` 上的事件：`sitemascot:open`、`sitemascot:close`、`sitemascot:message`、`sitemascot:reply`、
`sitemascot:error`。

---

## 安全模型

- **唯一凭证。** `ADMIN_PASSWORD`（可选 `ADMIN_USER`）是 Worker Secret。会话是 HMAC-SHA256 签名 Cookie
  （`HttpOnly`、`SameSite=Lax`、7 天），有 `SESSION_SECRET` 时用它签名。
- **暴力破解限流。** 每 IP 每分钟 8 次失败登录（isolate 内计数）。
- **每站点 Origin 白名单。** 留空表示「任意来源」——测试方便，上线前务必收紧。
- **限流。** `perIpPerDay` 按访客限每天提问数（记在 D1），`maxInputChars` 防止超长输入塞爆上下文。
- **密钥存放。** 挂件公钥本来就公开（`pk_…`）；插件 key 只存哈希；模型密钥和通知密钥存在你自己的 D1 行里，
  公开响应一律剥离，永不下发浏览器。
- **提示词面。** 访客文本会截断，且只作为 user 轮次传入；system prompt 在服务端拼装。

Worker 会发出去的东西只有两类：问题、检索片段、你的指令 → 你配置的模型提供商；交接文案 → 你配置的通知渠道。
没有分析，没有遥测。

---

## 成本

| 组成部分 | 免费额度实际情况 |
|---|---|
| Workers | 每天 10 万请求 |
| D1 | 免费存储 + 每日行读取 |
| Workers AI | 每天 10,000 neurons（几百条短回答） |
| 静态资源 | 走 Workers 静态资源，无额外服务 |
| 通知 | Telegram 与 webhook 免费；邮件走 Resend 免费额度 |

现实天花板：个人站或小店，每天几十到一两百个问题。超过之后 Workers Paid $5/月，代码一行不用改。

---

## 常见问题

**登录一直失败？** `ADMIN_PASSWORD` 没设，或者输错了。打开 `/app/` 的部署自检页：它会告诉你 Worker 能不能看到这个
Secret，并给出两种设置方式。刚设完就等 5 秒的自动检查，或者刷新一下。

**我重新绑定了 D1，控制台现在报错？** 空的或重建过的数据库现在都没关系：Worker 会在下一次请求自动建表，自检页里
的 *Database schema* 会显示状态。刷新一次；还报错就再跑一次 `npm run deploy`（会重新执行 `migrations/all.sql`）。

**怎么换模型？** 控制台 → **AI providers** → 改现有提供商，或再加一个，在站娘的 **Provider** 里指过去。不用重新
部署，也不是 Worker 变量。

**要花多少钱？** 免费额度够个人站或小店用。用免费模型一天问再多也不花钱；付费模型按提供商的价格按 token 计。
只有超过免费额度才需要 Workers Paid $5/月。

**完全没有 Cloudflare 账号能跑吗？** 开发可以：`npm run dev` 用 `wrangler.dev.jsonc`，模拟本地 D1 + 假模型。
真正部署永远读 `wrangler.jsonc`。

**D1 的 `database_id` 在哪？** 仓库里刻意没有。`npm run deploy` 会自动写进 `wrangler.jsonc`；没有 id 时
Wrangler 4.45+ 也会自己创建。

---

## 本地开发

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev，SITEMASCOT_MOCK=1
npm run db:local                 # 建表到模拟 D1（wrangler.dev.jsonc）
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 对着运行中的 Worker 做端到端检查
```

`npm run dev` 用 `wrangler.dev.jsonc`（假数据库 id、模拟模型），所以你没有任何 Cloudflare 账号也能先把界面点一遍。
真正部署永远读 `wrangler.jsonc`。

目录结构：

```
src/            Worker：路由（admin、public、embed）、认证、D1 访问、BM25 检索、提供商、通知、schema
admin/          React 控制台（Vite）→ 构建进 public/app
public/         落地页、embed.js 挂件、favicon
docs/           GitHub Pages：落地页 + 部署指南
migrations/     D1 表结构（0001 初始、0002 通知、0003 提供商、0005 上传、0006 问题与用量、all.sql）
scripts/        setup-cloudflare、migrate、smoke、i18n
```

---

## 路线图

- [ ] 流式回答（SSE），打字指示器跟真实 token 同步
- [ ] 导入 `sitemap.xml`，以及带差异对比的「重新抓取」
- [ ] 👍/👎 反馈存进 D1，生成「答得最差的问题」
- [ ] 控制台多语言（先做简体中文）
- [ ] 站娘预设（头像、配色、语气），可以导出 JSON 互相分享
- [ ] 在通用 webhook 之上加 Slack / 飞书预设

欢迎 PR —— 尤其是分词改进、模型适配和翻译。

---

## 参与贡献

先读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [SECURITY.md](SECURITY.md)。本 README 的翻译按 `README.<lang>.md`
组织：复制英文版，翻译散文，代码块保持原样。

## 许可证

MIT。拿去用、拿去 fork、拿去卖给客户 —— 保留版权声明即可。