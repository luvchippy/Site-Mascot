# Security

## Reporting

Open a private advisory at
[github.com/luvchippy/Site-Mascot/security/advisories/new](https://github.com/luvchippy/Site-Mascot/security/advisories/new),
or email the address on the maintainer's GitHub profile. Please do not file a public issue for anything exploitable.

Expect an acknowledgement within a few days. This is a small project maintained in spare time - there is no bounty,
but credit in the release notes if you want it.

## Threat model, in one page

Site-Mascot is a self-hosted widget. The operator controls the Worker, the D1 database and every secret. Two kinds of
people touch it:

1. **Visitors** - untrusted. They send text to `/v1/chat` and can read the widget bundle and the public site key.
2. **The operator** - trusted, authenticated with a single password.

### Deployment and provisioning

- `npm run deploy` (or the Deploy to Cloudflare button) may create and bind the D1 database on your behalf. That is
  the only automated account change, it happens only when you run the deploy, and it degrades to plain Wrangler
  auto-provisioning when `CLOUDFLARE_API_TOKEN` is absent.
- The repo ships without a `database_id`. The id is account-specific and written into `wrangler.jsonc` at deploy
  time - never committed for you.
- The Worker creates the schema on its first request if the database is empty. The setup report (`/api/setup`) exposes
  only booleans and the admin username, never secret values, and requires no login.

### What visitors can do

- Read the public key (`pk_…`) and the public config. That is by design: it is a widget, not a secret.
- Send arbitrary text. Mitigations: length cap (`limits.maxInputChars`), per-visitor daily cap
  (`limits.perIpPerDay`), origin allow-list, and a system prompt that reads server-side only.
- Try to make the model leak the system prompt or invent facts. Mitigation: grounded answers only, an explicit
  "say you could not find it" rule, and hand-off for refund/legal/human questions. Prompt injection is never fully
  solvable - treat model output as untrusted text, which is what the widget does (it renders with `textContent`).

### What visitors cannot do

- Reach the console: `/api/*` requires an HMAC-signed `HttpOnly` cookie issued after a constant-time password check.
- Read model API keys: they are stripped from every public response (`publicConfig`).
- Use your key from another domain: the origin allow-list is enforced server-side, not in the browser.
- Exhaust your quota with one IP: the daily counter lives in D1 keyed by `(site, day, ip)`.

### Known limits

- Login throttling is per isolate (8 attempts/minute). It is a speed bump, not a WAF.
- The `ADMIN_PASSWORD` is the whole security model. Use a long random value, rotate with
  `npx wrangler secret put ADMIN_PASSWORD`, and set `SESSION_SECRET` so rotating the password does not recycle
  sessions. `ADMIN_USER` ships as `admin` and is not a secret.
- Model API keys are stored in your own D1 row in plaintext, because the Worker needs to send them upstream. Anyone
  with database access has them. Use a scoped, rate-limited key.
- An empty *Allowed origin* accepts any site. That is convenient while testing and wrong in production - set it.
- The widget renders inside a Shadow DOM but shares the page; a hostile page can still read `SiteMascot.config()`.
  Nothing secret is in there.

### Data leaving the Worker

Only what you configured: the visitor's question, the retrieved chunks, your owner instructions, and the FAQ entries
that fit in the prompt - sent to the model provider you chose. No telemetry, no analytics, no third-party requests from
the widget.

---

# 安全（中文）

## 报告漏洞

请到
[github.com/luvchippy/Site-Mascot/security/advisories/new](https://github.com/luvchippy/Site-Mascot/security/advisories/new)
开私密 advisory，或发邮件到维护者 GitHub 主页上的地址。任何可能被利用的问题都不要开公开 issue。

通常几天内会回复。这是业余时间维护的小项目——没有赏金，但如果你愿意，会在 release notes 里致谢。

## 一页说完威胁模型

Site-Mascot 是自托管挂件：Worker、D1 数据库和所有密钥都由使用者控制。碰它的人分两类：

1. **访客**——不可信。他们往 `/v1/chat` 发文本，能读到挂件代码和站点公钥。
2. **使用者**——可信，靠一个密码认证。

### 部署与资源创建

- `npm run deploy`（或 Deploy to Cloudflare 按钮）可能替你创建并绑定 D1。这是唯一的自动账号变更，只在你主动
  部署时发生；没有 `CLOUDFLARE_API_TOKEN` 时会退回 Wrangler 自己的自动创建。
- 仓库里不带 `database_id`。id 是账号相关的，部署时才写进 `wrangler.jsonc`，不会替你提交。
- 数据库为空时，Worker 首次请求会自建表。自检报告（`/api/setup`）只暴露布尔状态和管理员用户名，绝不含密钥值，
  也不需要登录。

### 访客能做什么

- 读站点公钥（`pk_…`）与公开配置。这是设计如此：它本来就是挂件，不是密钥。
- 发任意文本。缓解手段：长度上限（`limits.maxInputChars`）、按访客的每日上限（`limits.perIpPerDay`）、Origin
  白名单，以及只在服务端读取的 system prompt。
- 试图让模型泄露 system prompt 或编造事实。缓解：只允许接地回答，明确「找不到就说找不到」的规则，退款/法律/
  人工问题走交接。提示词注入永远无法彻底解决——把模型输出当作不可信文本，挂件就是这么做的（用 `textContent`
  渲染）。

### 访客不能做什么

- 进控制台：`/api/*` 需要常时比较密码后签发的 HMAC `HttpOnly` Cookie。
- 读模型 API key：公开响应一律剥离（`publicConfig`）。
- 从别的域名用你的 key：Origin 白名单在服务端校验，不在浏览器里。
- 用一个 IP 耗尽额度：每日计数在 D1，按 `(site, day, ip)` 记账。

### 已知边界

- 登录限流是按 isolate 的（每分钟 8 次）。它只是减速带，不是 WAF。
- `ADMIN_PASSWORD` 就是全部安全模型。用长随机值，用 `npx wrangler secret put ADMIN_PASSWORD` 轮换，并设置
  `SESSION_SECRET`，这样换密码不会把所有人踢下线。`ADMIN_USER` 默认是 `admin`，不是密钥。
- 模型 API key 以明文存在你自己的 D1 行里，因为 Worker 要拿它去请求上游。能读数据库的人就能拿到它——用带限额的
  专用 key。
- *Allowed origin* 留空表示接受任意站点。测试时方便，生产环境是错的——务必填。
- 挂件渲染在 Shadow DOM 里，但仍与页面共享全局；恶意页面仍能读 `SiteMascot.config()`。那里面没有密钥。

### Worker 会发出去的数据

只有你配置的部分：访客的问题、检索片段、你的附加指令，以及塞进提示词的 FAQ 条目——发给你选的模型提供商。
没有遥测、没有分析，挂件本身不发第三方请求。