<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - 给你网站配一位客服娘" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
  <img alt="license" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="runtime" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="runtime deps" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="docs" src="https://img.shields.io/badge/docs-deploy%20guides-111?style=flat-square" />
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

**访客不会去读你的说明书，他们只想跟客服娘说话。** Site-Mascot 把一个「客服娘」挂在网站角落——平时只露出半个
身子，鼠标移上去才滑出来——她只用你指定过的页面回答，别的不知道就老老实实说不知道。

一个 Cloudflare Worker，一个 D1 数据库，想放几位客服娘、几个站点、几个 AI 提供商都行。没有向量库、没有队列、
没有月费。

```
你的站点  ──<script src="/e/pk_….js">──►  Worker  ──►  D1（客服娘、页面、FAQ、提供商）
                                            │
                                            ├──► BM25 检索（Worker 内 JS）
                                            ├──► Workers AI 或任意 OpenAI 兼容模型
                                            └──► 交接时推送到 Telegram / webhook / 邮箱
```

<p align="center">
  <a href="https://luvchippy.github.io/Site-Mascot/docs/"><img alt="查看部署文档" src="https://img.shields.io/badge/📘_部署文档-CLI_%2B_控制台-4f46e5?style=for-the-badge" height="30" /></a>
</p>

---

## 为什么做这个

几乎所有「AI 客服」都要 $19–99/月，把你的知识库存到他们服务器上、塞进他们的挂件、按他们的审美决定长相。如果你
只有个人主页、工作室页面或小店，你想要的其实是三件事：**答案来自你自己的页面**、**客服娘长成你网站的样子**、
**流量小的时候不产生账单**。

| | Site-Mascot | 托管型客服机器人 |
|---|---|---|
| 月费 | **免费额度内 $0** | $19 – $99 |
| 知识库在哪 | **你自己的 D1 数据库** | 他们云上 |
| 客服娘人设 | **每个站点独立，全可改** | 通常只有一副嘴脸 |
| AI 提供商 | **随便换、可共享，任何兼容端点** | 由他们决定 |
| 交接提醒 | **Telegram / webhook / 邮件，都是你的** | 他们支持的集成清单 |
| 能不能逐行读 | **能，MIT** | 不能 |

---

## 截图

| 客服娘——卡片式层级 | AI 提供商 |
|---|---|
| ![客服娘列表](docs/console-mascots.png) | ![提供商](docs/console-providers.png) |

| 深色模式 | 挂件实装效果 |
|---|---|
| ![深色](docs/console-mascots-dark.png) | ![挂件](docs/widget-open.png) |

---

## 你会得到什么

- **多个客服娘、多个站点。** 每位有自己的名字、头像、主色、语气、允许来源和一行嵌入代码。控制台就是一叠卡片：
  客服娘 → 站点 → 大脑 → 代码片段。
- **提供商是一份列表，不是一个输入框。** Workers AI 和任意 OpenAI 兼容端点（智谱、DeepSeek、Groq、OpenRouter、
  Ollama）并存，每位客服娘挑一个用。一个 key 可以伺候好几位。
- **她只被允许用你给的知识。** 给一个网址（跟一层同站链接）、贴文本、或写 FAQ。全部切块进 D1，用 BM25 排序——
  没有 embedding 费用、没有向量数据库、每次查询零成本。
- **中英混排分词。** 中文按「单字 + 二元组」索引，英文整词加轻量词干，所以问「return」也能撞上写「Returns」的页面。
- **半个身子藏在边缘。** 平时露一半，鼠标移上去滑出来。左右、尺寸、距底、主色、头像、动效、面板宽度、圆角、
  提示音、未读红点，全是配置，不用重新构建。
- **跟随站点背景的深浅色。** `auto` 会采样宿主页面背景亮度，深色面板不会落到白站上（反过来也不会）。
- **一个真正的控制台** `/app`：深浅色 + 中英双语（🌏 切换），密码门禁走 Worker 密钥。Worker 根路径直接跳控制台，
  介绍页在 `/welcome.html`。
- **能落地的交接。** 退款、法律、「我要人工」这类问题直接跳过模型，亮出你的联系方式，同时推一条到 Telegram、
  webhook 或邮箱，同一会话只提醒一次。
- **插件化。** `POST /v1/chat`（Bearer key）+ `siteMascot.open/ask/close` + `sitemascot:*` 事件。

---

## 快速开始

**所有资源都由你自己创建**——这个仓库不会去动你的 Cloudflare 账号。第一次部署失败（或者部署出一个没有数据库的
Worker）是正常的，照着报错走一遍就对了。

**完整图文步骤：[部署文档站](https://luvchippy.github.io/Site-Mascot/docs/)**

```bash
git clone https://github.com/luvchippy/Site-Mascot
cd Site-Mascot
npm install
npx wrangler login

# 1. 你自己的数据库——把它打印的 id 抄下来
npx wrangler d1 create site-mascot

# 2. 把 id 填进 wrangler.jsonc，取消 "d1_databases" 那段注释，然后
npm run db:remote

# 3. 系统里唯一的凭证（是 secret，永远不要写进文件）
npx wrangler secret put ADMIN_PASSWORD

# 4. 上线
npm run deploy
```

然后打开 `https://site-mascot.<你的子域>.workers.dev/`——**根路径会直接跳到控制台 `/app`**，介绍页在
`/welcome.html`。登录 → 加一个 **AI 提供商** → 建一位**客服娘** → 喂**知识库** → 复制嵌入代码。

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- 命令行路线：[docs/cloudflare-cli.html](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- 纯网页（不用终端）：[docs/cloudflare-dashboard.html](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### 环境变量与密钥

| 名称 | 类型 | 用途 |
|---|---|---|
| `ADMIN_USER` | 普通变量 | 登录名，默认 `admin` |
| `ADMIN_PASSWORD` | **密钥（secret）** | 系统唯一凭证：`wrangler secret put`，或在控制台 Variables and Secrets 里加 |
| `SESSION_SECRET` | 密钥，可选 | 换密码时不让所有会话失效 |

### 模型提供商

| 类型 | 控制台里怎么填 | 说明 |
|---|---|---|
| **Workers AI** | `@cf/…` 模型 id，例如 `@cf/qwen/qwen2.5-7b-instruct` | 需要取消 `ai` 绑定注释；每天有免费额度，不需要 key |
| **OpenAI 兼容** | base URL + key + model | 智谱 `https://open.bigmodel.cn/api/paas/v4`（`glm-4-flash` 免费）、DeepSeek、Groq、OpenRouter、本地 Ollama |

---

## 一次提问是怎么被回答的

1. 挂件把最近 12 轮对话用站点公钥 POST 到 `/v1/chat`。
2. Worker 先按这位客服娘的白名单校验 `Origin`，再在 D1 里累加该访客当天的次数。
3. 检索：查询词先用 SQL 在 `lower(body)` 上 `LIKE` 粗筛，再在 JS 里做 BM25 精排，取前 6 块塞进 6 kB 上下文预算。
4. 拼提示词：内置规则 → 你的附加指令 → 人工联系方式 → FAQ 条目 → 原文片段。
5. 由这位客服娘绑定的提供商作答。检索为空就把回答压回兜底话术，挂件同时显示交接卡片。
6. 两条消息写进 D1（`messages`），返回里带 `sources[]` 与 `handoff` 标记。
7. 发生交接（或提供商报错）时触发通知扇出：Telegram、webhook、邮件，三个都可不填，同一会话去重。

接地规则不是提示词里的建议，而是结构本身：上下文为空就等于「我不知道」，绝不猜。

---

## 配置

每位客服娘一整列 JSON，全部在控制台里改。默认值见 [`src/env.ts`](src/env.ts)。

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
  "model": "@cf/qwen/qwen2.5-7b-instruct",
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
### `GET /v1/health` —— `{"ok":true,"name":"Site-Mascot","version":"0.1.0","database":true,"ai":true}`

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

- **唯一凭证。** `ADMIN_PASSWORD`（可选 `ADMIN_USER`）是 Worker 密钥。会话是 HMAC-SHA256 签名 Cookie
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

| 现象 | 原因 / 处理 |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | 你还没把数据库绑定接上。创建 D1、填 id、取消 `d1_databases` 注释、重新部署。 |
| 控制台显示「这个 Worker 还没有数据库」 | 同一个原因，只是改成运行时提示——那个提示里有文档链接。 |
| `no such table: sites` | 表结构没灌：`npm run db:remote`。 |
| 登录一直失败 | `ADMIN_PASSWORD` 没设：命令行用 secret，网页端用 Variables and Secrets。 |
| 显示 `No AI binding` | `ai` 绑定被注释了——取消注释，或改用 OpenAI 兼容提供商。 |
| 新页面没被用上 | 没索引：Knowledge 里看文档数，再用与页面用词相近的问题试。 |
| `origin not allowed` | 在 *Allowed origin* 里填精确来源，多个用逗号隔开，末尾不要带斜杠。 |
| `429 Daily limit reached` | 撞到 `limits.perIpPerDay`——到 Assistant → Guard rails 调大。 |

---

## 本地开发

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev，SITEMASCOT_MOCK=1
npm run db:local                 # 建表到模拟 D1（wrangler.dev.jsonc）
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 项端到端检查（对着运行中的 Worker）
```

`npm run dev` 用 `wrangler.dev.jsonc`（假数据库 id、模拟模型），所以你没有任何 Cloudflare 账号也能先把界面点
一遍。真正部署永远读 `wrangler.jsonc`。

目录结构：

```
src/            Worker：路由（admin、public、embed）、认证、D1 访问、BM25 检索、提供商、通知
admin/          React 控制台（Vite）→ 构建进 public/app
public/         落地页、embed.js 挂件、favicon
docs/           GitHub Pages：落地页 + 部署指南
migrations/     D1 表结构（0001 初始、0002 通知、0003 提供商）
scripts/        migrate、smoke
```

---

## 路线图

- [ ] 流式回答（SSE），打字指示器跟真实 token 同步
- [ ] 导入 `sitemap.xml`，以及带差异对比的「重新抓取」
- [ ] 👍/👎 反馈存进 D1，生成「答得最差的问题」
- [ ] 控制台多语言（先做简体中文）
- [ ] 客服娘预设（头像、配色、语气），可以导出 JSON 互相分享
- [ ] 在通用 webhook 之上加 Slack / 飞书预设

欢迎 PR —— 尤其是分词改进、模型适配和翻译。

---

## 参与贡献

先读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [SECURITY.md](SECURITY.md)。本 README 的翻译按 `README.<lang>.md`
组织：复制英文版，翻译散文，代码块保持原样。

## 许可证

MIT。拿去用、拿去 fork、拿去卖给你的客户 —— 保留版权声明即可。