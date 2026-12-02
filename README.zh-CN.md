<div align="center">
  <img src="docs/banner.svg" alt="noclerk - 给网站配一个 AI 前台" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/noclerk/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/luvchippy/noclerk?style=flat-square&color=111" /></a>
  <img alt="license" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="runtime" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="runtime deps" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="build" src="https://img.shields.io/badge/build-vite%20%2B%20wrangler-111?style=flat-square" />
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

**访客不会去读你的 FAQ，他们只想问。** noclerk 是一个住在网站边缘、平时只露出半个身子的 AI 前台：它只用你
索引过的页面回答问题，一旦访客需要真人，就立刻把你叫过来。

一个 Cloudflare Worker，一个 D1 数据库。没有向量库、没有队列、没有定时任务、没有月费。

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## 为什么做这个

几乎所有「AI 客服」产品都要 $19–99/月，把你的知识库存到他们服务器上、塞进他们的挂件、按他们的审美决定长相。
如果你只有个人主页、工作室页面或小店，你真正需要的只有三件事：**从你的页面里找答案**、**长成你网站的样子**、
**流量小的时候不花钱**。

noclerk 就是这三件事，大约 4 千行，你一个下午能读完。

| | noclerk | 托管型客服机器人 |
|---|---|---|
| 月费 | **免费额度内 $0** | $19 – $99 |
| 知识库在哪 | **你自己的 D1 数据库** | 他们云上 |
| 挂件长相 | 配置项 + 单页覆盖 | 通常固定 |
| 交接提醒 | **Telegram / webhook / 邮件，都是你的** | 他们支持的集成清单 |
| 插件入口 | **公开 HTTP API + window 事件** | 厂商 SDK |
| 能不能逐行读 | **能，MIT** | 不能 |

---

## 截图

| 控制台 - 提示词与实时预览 | 挂件展开态 |
|---|---|
| ![控制台](docs/console-assistant.png) | ![挂件](docs/widget-open.png) |

| 知识库 | 外观 |
|---|---|
| ![知识库](docs/console-knowledge.png) | ![外观](docs/console-look.png) |

---

## 你会得到什么

- **知识来自你自己的页面。** 给一个网址（默认跟一层同站链接）、直接贴文本、或手写 FAQ 条目。全部切块存进 D1，
  用 BM25 排序 —— 没有 embedding 费用、没有向量数据库、每次查询零成本。
- **中英混排分词。** 中文按「单字 + 二元组」索引，英文按整词，中文提问能命中中文页面，且不用引入分词库。
- **半个身子藏在边缘的挂件。** 平时只露出一半，鼠标移上去滑出来。左右位置、尺寸、距底距离、主色、头像、动效、
  面板宽度、圆角、提示音、未读红点、"答案来源"标签，全部配置，不用重新构建。
- **跟随站点背景的深浅色。** `auto` 模式下挂件会采样宿主页面背景亮度，深色面板不会落到白站上（反过来也不会）。
- **一个真正的控制台。** `/app` 用 Worker 密钥做密码门禁、HMAC 签名 Cookie、暴力破解限流。提示词、语气、语言、
  交接邮箱、模型密钥、限流、iframe 实时预览、嵌入代码，全在里面。
- **能落地的交接。** 退款、法律、"我要人工"这类问题直接跳过模型，亮出你的联系方式 —— 还能顺手推一条到你的
  Telegram、webhook 或邮箱，别让线索死在一个标签页里。
- **插件化。** `POST /v1/chat`（Bearer key）+ `NoClerk.open/ask/close` + `window` 上的 `noclerk:*` 事件。

---

## 快速开始

需要 Node 20+、一个 Cloudflare 账号，以及大约五分钟。

```bash
git clone https://github.com/luvchippy/noclerk
cd noclerk
npm install
npx wrangler login

# 一条命令：创建 D1、把 database_id 写进 wrangler.jsonc、灌入表结构
npm run setup

# 系统里唯一的凭证
npx wrangler secret put ADMIN_PASSWORD

npm run deploy
```

然后：

1. 打开 `https://noclerk.<你的子域>.workers.dev/app`，用 `admin` + 刚才设的密码登录。
2. **Websites → New website**，起个名字，把域名填进 *Allowed origin*。
3. **Knowledge**，贴上你的 FAQ，或直接填 `https://yoursite.com/faq` 让它爬 10 个页面。
4. **Embed**，复制那一行 `<script>` 粘到你网站 `</body>` 前。

```html
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### 用 Cloudflare 的 Git 构建（而不是命令行）部署

Workers Builds 是去 clone 你的仓库来构建的，所以 **`database_id` 必须提交进仓库**，不能在部署时临时传：

1. 本地先跑一次 `npm run setup` —— 它会把 `wrangler.jsonc` 里的占位 id 换成真实 id。把这个文件提交上去。
2. 控制台里进 **Workers → 你的 worker → Settings → Variables and Secrets**，添加加密变量 `ADMIN_PASSWORD`
   （需要改用户名就再加 `ADMIN_USER`）。构建环境里没有你用 `wrangler secret put` 设的密钥。
3. push。如果构建仍然报
   `D1 binding 'DB' references database … which was not found [code: 10181]`，说明 `wrangler.jsonc` 里还是那串
   `00000000-…` 占位符。

### 自定义域名（可选，但推荐）

Workers → 你的 worker → **Settings → Domains & Routes → Add custom domain**，比如 `clerk.yoursite.com`，
之后用这个域名嵌代码。

### 模型选择

| 提供方 | 控制台里怎么填 | 说明 |
|---|---|---|
| **Workers AI**（默认） | 模型 id，如 `@cf/qwen/qwen2.5-7b-instruct` | 用 `wrangler.jsonc` 里已有的 `AI` 绑定；每天有免费 neuron 额度 |
| **OpenAI 兼容** | base URL + key + model | 智谱 `https://open.bigmodel.cn/api/paas/v4`（`glm-4-flash` 免费）、DeepSeek、Groq、OpenRouter、本地 Ollama |

不想要 `AI` 绑定？从 `wrangler.jsonc` 删掉，改用 OpenAI 兼容端点即可。

---

## 一次提问是怎么被回答的

1. 挂件把最近 12 轮对话用站点公钥 POST 到 `/v1/chat`。
2. Worker 先按站点白名单校验 `Origin`，再在 D1 里累加该访客当天的次数。
3. 检索：查询词先用 SQL `LIKE` 粗筛（便宜的召回），再在 JS 里做 BM25 精排，取前 6 块，塞进 6 kB 的上下文预算。
4. 拼提示词：内置规则 → 你的附加指令 → 人工联系方式 → FAQ 条目 → 原文片段。
5. 模型作答。如果检索结果为空，回答会被压回你设定的兜底话术，挂件同时显示交接卡片。
6. 两条消息都写进 D1（`messages`），返回里带 `sources[]` 和 `handoff` 标记。
7. 若 `handoff` 为真（或模型调用失败），触发通知扇出：Telegram、webhook、邮件，三个都可不填，同一会话去重。

接地规则不是写在提示词里的建议，而是结构本身：上下文为空就等于「我不知道」，绝不猜。

---

## 配置

每个站点一整列 JSON，全部在控制台里改。默认值见 [`src/env.ts`](src/env.ts)。

| 分组 | 字段 |
|---|---|
| `brand` | `name`、`avatar`（emoji 或图片 URL）、`accent`、`theme`（`auto` / `light` / `dark`） |
| `launcher` | `side`、`bottom`、`size`、`peek`、`animation`（`slide` / `scale` / `fade`）、`speed` |
| `panel` | `width`、`radius`、`title`、`subtitle`、`greeting`、`placeholder`、`sound`、`notify`、`sources`、`autoOpen`、`autoOpenDelay` |
| `prompt` | `system`（附加指令）、`tone`、`language`、`fallback`、`handoff` |
| `contact` | `email`、`url`、`label` |
| `model` | `provider`、`baseUrl`、`apiKey`、`model`、`temperature`、`maxTokens` |
| `notify` | `enabled`、`onHandoff`、`onError`、`webhook`、`telegramToken`、`telegramChat`、`emailTo`、`emailFrom`、`resendKey`、`windowMinutes` |
| `limits` | `perIpPerDay`、`maxInputChars` |

### 单页覆盖

一个 Worker 能服务多种长相。脚本加载前写在 `window.noclerk` 上的值，优先级高于已保存的配置：

```html
<script>
  window.noclerk = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## 通知

打开 **Assistant → Ping me**。什么都不填也能用，只选你真正在用的渠道。

| 渠道 | 你需要准备 | 说明 |
|---|---|---|
| **Telegram** | [@BotFather](https://t.me/BotFather) 给的 bot token + 你的 chat id | 免费、即时、手机能收；个人站最靠谱的选择 |
| **Webhook** | 任意 URL | JSON `POST`，同时带 `text`（Slack 可用）和 `content`（Discord 可用），以及 `question`、`answer`、`session`、`origin`、`reason` |
| **邮件** | [Resend](https://resend.com) API key + 已验证的发件地址 | Workers 不能直接发信；Resend 免费额度 3000 封/月 |

两个触发条件都可以单独关：**交接时**（访客要人工，或没匹配到资料）和**模型报错时**。`windowMinutes`（默认 10）
让同一个会话在窗口内只提醒一次，话多的访客不会变成你的寻呼机。

推送体示例：

```json
{
  "type": "handoff",
  "site": { "id": "s_…", "name": "Acme Studio" },
  "question": "订单 1234 我要退款",
  "answer": "…",
  "session": "s_ab12cd34",
  "origin": "https://acme.com",
  "reason": "handoff",
  "text": "🛎️ Acme Studio - a visitor needs you …",
  "content": "🛎️ Acme Studio - a visitor needs you …",
  "at": "2026-12-02T15:19:27.944Z"
}
```

---

## API

### `POST /v1/chat`

```bash
curl https://noclerk.you.workers.dev/v1/chat \
  -H 'content-type: application/json' \
  -H 'authorization: Bearer nc_xxxxxxxxxxxx' \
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
- 出错统一是 JSON：`{"error":"…"}`，状态码 400 / 401 / 403 / 429 / 502。

### `GET /v1/site/:key` —— 公开配置（凭证已剥离）
### `GET /v1/health` —— `{"ok":true,"name":"noclerk","version":"0.1.0"}`

### 挂件运行时

```js
NoClerk.open(); NoClerk.close(); NoClerk.toggle();
NoClerk.ask('你们几点开门？');   // 打开并发送
NoClerk.reset();                // 清空对话
NoClerk.config();               // 当前生效的配置
```

`window` 上的事件：`noclerk:open`、`noclerk:close`、`noclerk:message`、`noclerk:reply`、`noclerk:error`。

---

## 安全模型

- **唯一凭证。** `ADMIN_PASSWORD`（可选 `ADMIN_USER`，默认 `admin`）用 `wrangler secret put` 或控制台设置。
  会话是 HMAC-SHA256 签名的 Cookie（`HttpOnly`、`SameSite=Lax`、7 天），有 `SESSION_SECRET` 时用它签名。
- **暴力破解限流。** 每个 IP 每分钟 8 次失败登录（isolate 内计数）。
- **每站点 Origin 白名单。** 留空表示「任意来源」—— 测试方便，上线前务必收紧。
- **限流。** `perIpPerDay` 按访客限每天提问数（记在 D1），`maxInputChars` 防止超长输入塞爆上下文。
- **密钥存放。** 挂件公钥本来就公开（`pk_…`）；插件 key 只存哈希；模型密钥和通知密钥存在你自己的 D1 行里，
  所有公开响应都会剥离，永不下发到浏览器。
- **提示词面。** 访客文本会截断，且只作为 user 轮次传入；system prompt 在服务端拼装，绝不回显。

Worker 会发出去的东西只有两类：问题、检索到的片段、你的指令 → 发给你配置的模型提供方；交接文案 → 发给你
配置的通知渠道。没有分析、没有遥测。

---

## 成本

| 组成部分 | 免费额度实际情况 |
|---|---|
| Workers | 每天 10 万请求 |
| D1 | 免费存储 + 每日行读取；几千个知识块、每天几百次问答很宽裕 |
| Workers AI | 每天 10,000 neurons —— 几百条短回答；具体速率看你选的模型，控制台可见 |
| 静态资源 | 走 Workers 静态资源，无额外服务 |
| 通知 | Telegram 与 webhook 免费；邮件走 Resend 免费额度 |

免费额度的现实天花板：个人站或小店，每天几十到一两百个问题。超过之后 Workers Paid 是 $5/月，代码一行不用改。

---

## 常见问题

| 现象 | 原因 / 处理 |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | `wrangler.jsonc` 里还是全 0 占位符。跑 `npm run setup`，提交这个文件，重新部署（见上面的 Git 构建说明）。 |
| 控制台提示 *Could not load sites* / `no such table` | 表结构没灌：`npm run db:remote`。 |
| 登录一直失败 | `ADMIN_PASSWORD` 没设。`wrangler secret put ADMIN_PASSWORD`；Git 构建则在控制台加变量。 |
| 显示 `No AI binding`，回答 500 | `ai` 绑定缺失，或账号没开 Workers AI。加上 `"ai": { "binding": "AI" }`，或改用 OpenAI 兼容模型。 |
| 挂件返回 `origin not allowed` | 在 **Allowed origin** 里填写精确来源，多个用逗号隔开，末尾不要带斜杠。 |
| `429 Daily limit reached` | 撞到 `limits.perIpPerDay`（或你在共享出口 IP 后面）。到 **Assistant → Guard rails** 调大。 |
| 新页面没被用上 | 索引是按站点算的：先看 **Knowledge** 里的文档数，再用与页面用词相近的问题试。 |

---

## 本地开发

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev，NOCLERK_MOCK=1
npm run db:local                   # 本地 D1 建表
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 项端到端检查（对着运行中的 Worker）
```

`NOCLERK_MOCK=1` 会把模型换成本地回显（引用检索到的片段），所以你不需要任何 API key、也不联网就能调控制台和
挂件。`npm run build` 只在 `deploy` 前需要 —— Vite 把控制台产物输出到 `public/app`，Wrangler 作为静态资源上传。

目录结构：

```
src/            Worker：路由（admin、public、embed）、认证、D1 访问、BM25 检索、模型适配、通知
admin/          React 控制台（Vite）→ 构建进 public/app
public/         落地页、embed.js 挂件、favicon
migrations/     D1 表结构
scripts/        setup、migrate、smoke
```

---

## 路线图

- [ ] 流式回答（SSE），打字指示器跟真实 token 同步
- [ ] 导入 `sitemap.xml`，以及带差异对比的"重新抓取"按钮
- [ ] 👍/👎 反馈存进 D1，生成"答得最差的问题"视图
- [ ] 控制台多语言（先做简体中文）
- [ ] 在通用 webhook 之上加 Slack / 飞书预设
- [ ] 更多挂件预设，并公开主题 JSON 方便互相分享

欢迎 PR —— 尤其是分词改进、模型适配和翻译。

---

## 参与贡献

先读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [SECURITY.md](SECURITY.md)。控制台的翻译按 `README.<lang>.md`
组织：复制英文版，翻译散文，代码块保持原样。

## 许可证

MIT。拿去用、拿去 fork、拿去卖给你的客户 —— 保留版权声明即可。