# Contributing

Thanks for looking. Site-Mascot is deliberately small - a Worker, a console, one widget file - so most changes stay
readable in a single sitting. Here is how to work on it without fighting the setup.

## Setup

```bash
npm install
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                   # schema into the simulated D1 (wrangler.dev.jsonc)
npm run dev                        # http://127.0.0.1:8787/app
```

In another terminal:

```bash
npm run smoke                      # end-to-end checks against the running Worker
npm run typecheck                  # Worker + console (tsc, no emit)
npm run build                      # console → public/app
npm run i18n                       # docs/i18n key check
```

There are two Wrangler configs on purpose:

| File | Used by | Database |
|---|---|---|
| `wrangler.dev.jsonc` | `npm run dev`, `npm run db:local`, CI | simulated local D1, dummy id, `SITEMASCOT_MOCK` model |
| `wrangler.jsonc` | `npm run deploy` | your own D1: the repo ships **without** a `database_id`; the deploy finds or creates `site-mascot`, writes the id in, and applies `migrations/all.sql` |

That is what lets contributors run the whole thing with no Cloudflare account, while operators get a working database
without touching SQL.

## Where things live

| Path | What |
|---|---|
| `src/index.ts` | Hono app, security headers, "no database" guard, per-request self-migration, static fallback |
| `src/setup.ts` | the deployment-check report (`/api/setup`): D1, schema, ADMIN_USER, ADMIN_PASSWORD |
| `src/schema.ts` | idempotent schema, generated from `migrations/all.sql` (`npm run schema`) |
| `src/routes/admin.ts` | console API: auth, mascots (sites), providers, docs, FAQ, keys, test bench |
| `src/routes/public.ts` | `/v1/*`: the public chat API, CORS and rate limits |
| `src/routes/embed.ts` | `/e/<key>.js` (config-baked widget) and `/preview` |
| `src/retrieval.ts` | tokenizer (CJK unigrams/bigrams + English stemming), chunker, BM25 |
| `src/chat.ts` | `resolveModel` (provider lookup) and the answer pipeline |
| `src/providers.ts` | Workers AI / OpenAI-compatible / demo |
| `src/notify.ts` | Telegram, webhook, Resend fan-out with per-conversation cooldown |
| `scripts/setup-cloudflare.mjs` | zero-touch D1 create/bind + `all.sql` + ADMIN_USER confirmation during `npm run deploy` |
| `admin/src/` | React console (Vite, no CSS framework), light + dark, responsive |
| `public/embed.js` | the widget, one dependency-free file |
| `public/welcome.html` | `/welcome` intro page served by the Worker |
| `docs/` | GitHub Pages: landing page and deployment guides |
| `docs/i18n/` | language switcher, one dictionary per README language |
| `scripts/i18n.mjs` | `extract` the English keys, `check` the dictionaries |

## What a good PR looks like

- Worker changes come with a line in `scripts/smoke.mjs` that would have failed before.
- UI changes keep the console dependency-light (no component library, no CSS-in-JS runtime), work in both themes, and
  stay usable at 390px wide.
- Widget changes keep `public/embed.js` dependency-free, must not break when `window.siteMascot` overrides a field, and
  must keep the ASCII-only-with-escapes rule so the file survives any editor.
- Prompt changes explain *why* in the commit message - the grounding rules are the product.
- Deploy changes keep the one-command story: `npm run deploy` must work on a fresh fork with no SQL and no manual
  database id, and must not fail when `CLOUDFLARE_API_TOKEN` is absent.

## Translations

The docs site is English in the markup; every other language is one dictionary
in `docs/i18n/`, loaded by the globe button in the header. To add or fix a
string:

```bash
# edit the HTML, add data-i18n="key", then
npm run i18n                      # check every language covers every key
node scripts/i18n.mjs extract     # regenerate docs/i18n/en.json + keys.json
```

`docs/i18n/README.md` holds the rules: keep code, commands, paths, error codes,
Cloudflare dashboard labels and console labels in English, and translate only
the prose around them. Languages are the same set as the README badges. New keys
may stay English in the non-English dictionaries as a fallback until someone
translates them - the check reports them as "same as English" but does not fail.

## Especially welcome

- Tokenizer improvements (CJK segmentation, synonyms, better stemming).
- Provider adapters that fit the existing OpenAI-compatible path.
- Translations of the console and the docs.
- Mascot presets shared as JSON (palettes, avatars, greetings).

## Not welcome

- Telemetry, analytics, third-party fonts or CDNs in the widget.
- Anything that ships user data to a service the operator did not configure.
- Hidden or automatic side effects: provisioning may only happen during an explicit deploy/`npm run` command, must be
  idempotent, and must degrade to plain Wrangler behaviour when no API token is available.
- New runtime dependencies without a strong reason.

## Security

Please do not open a public issue for a vulnerability - see [SECURITY.md](SECURITY.md).

## License

MIT. By contributing you agree your work is released under the same license.

---

# 参与贡献（中文）

感谢你有兴趣。Site-Mascot 刻意保持小：一个 Worker、一个控制台、一个挂件文件，大多数改动坐下来就能读完。下面是
不跟环境较劲的干活方式。

## 本地环境

```bash
npm install
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev，SITEMASCOT_MOCK=1
npm run db:local                   # 建表到模拟 D1（wrangler.dev.jsonc）
npm run dev                        # http://127.0.0.1:8787/app
```

另开一个终端：

```bash
npm run smoke                      # 对着运行中的 Worker 做端到端检查
npm run typecheck                  # Worker + 控制台（tsc，不产出）
npm run build                      # 控制台 → public/app
npm run i18n                       # 校验 docs/i18n 的键
```

仓库里故意放了两个 Wrangler 配置：

| 文件 | 谁在用 | 数据库 |
|---|---|---|
| `wrangler.dev.jsonc` | `npm run dev`、`npm run db:local`、CI | 模拟本地 D1、假 id、`SITEMASCOT_MOCK` 假模型 |
| `wrangler.jsonc` | `npm run deploy` | 你自己的 D1：仓库里**不带** `database_id`，部署时查找或创建 `site-mascot`，写回 id 并执行 `migrations/all.sql` |

所以贡献者没有 Cloudflare 账号也能把整套跑起来，而使用者不用碰 SQL 就能拿到可用的数据库。

## 代码在哪

| 路径 | 内容 |
|---|---|
| `src/index.ts` | Hono 应用、安全头、「无数据库」守卫、首次请求自动建表、静态兜底 |
| `src/setup.ts` | 部署自检报告（`/api/setup`）：D1、表结构、ADMIN_USER、ADMIN_PASSWORD |
| `src/schema.ts` | 幂等表结构，由 `migrations/all.sql` 生成（`npm run schema`） |
| `src/routes/admin.ts` | 控制台 API：认证、站娘（站点）、提供商、文档、FAQ、key、测试台 |
| `src/routes/public.ts` | `/v1/*`：公开聊天 API、CORS 与限流 |
| `src/routes/embed.ts` | `/e/<key>.js`（已烘焙配置的挂件）与 `/preview` |
| `src/retrieval.ts` | 分词（中文单字/二元组 + 英文词干）、切块、BM25 |
| `src/chat.ts` | `resolveModel`（提供商查找）与回答流水线 |
| `src/providers.ts` | Workers AI / OpenAI 兼容 / demo |
| `src/notify.ts` | Telegram、webhook、Resend 扇出，按会话冷却 |
| `scripts/setup-cloudflare.mjs` | `npm run deploy` 时零命令行创建/绑定 D1、执行 `all.sql`、确认 ADMIN_USER |
| `admin/src/` | React 控制台（Vite，无 CSS 框架），深浅色、响应式 |
| `public/embed.js` | 挂件，单文件、零依赖 |
| `public/welcome.html` | Worker 提供的 `/welcome` 介绍页 |
| `docs/` | GitHub Pages：落地页与部署指南 |
| `docs/i18n/` | 语言切换器，每种 README 语言一份词典 |
| `scripts/i18n.mjs` | `extract` 提取英文键、`check` 校验词典 |

## 什么样的 PR 算好

- 改 Worker 的 PR 要带一条 `scripts/smoke.mjs` 里「改之前会失败」的检查。
- 改 UI 的 PR 保持控制台依赖轻（不引组件库、不引 CSS-in-JS 运行时）、深浅色都能用、390px 宽下不横向溢出。
- 改挂件的 PR 保持 `public/embed.js` 零依赖，`window.siteMascot` 覆盖任意字段时不能坏，并遵守「只用 ASCII + 转义」
  的规则，保证任何编辑器都不会改坏文件。
- 改提示词的 PR 在 commit message 里解释*为什么*——接地规则就是产品本身。
- 改部署流程的 PR 要保持「一条命令」：全新 fork 上 `npm run deploy` 必须无需 SQL、无需手填数据库 id；没有
  `CLOUDFLARE_API_TOKEN` 时也不能失败。

## 翻译

文档站英文写在 HTML 里；其它语言各是一份 `docs/i18n/` 下的词典，由页头的 🌐 按钮按需加载。加或改一条文案：

```bash
# 改 HTML，加 data-i18n="key"，然后
npm run i18n                      # 校验每种语言都覆盖所有键
node scripts/i18n.mjs extract     # 重新生成 docs/i18n/en.json 与 keys.json
```

规则见 `docs/i18n/README.md`：代码、命令、路径、错误码、Cloudflare 控制台标签和控制台里的标签一律保留英文，只翻
周围的散文。语言集合与 README 徽章一致。新键在其它语言里可以先用英文兜底，等有人翻译——检查会提示「same as
English」，但不算失败。

## 特别欢迎

- 分词改进（中文切词、同义词、更好的词干）。
- 能塞进现有 OpenAI 兼容路径的提供商适配。
- 控制台与文档的翻译。
- 以 JSON 分享的站娘预设（配色、头像、开场白）。

## 不欢迎

- 遥测、分析、第三方字体或 CDN 进挂件。
- 任何把用户数据发到使用者没配置过的服务的改动。
- 隐藏或自动的副作用：创建资源只能发生在明确的 deploy/`npm run` 命令里，必须幂等，且在没有 API Token 时退回
  Wrangler 的默认行为。
- 没有充分理由的新运行时依赖。

## 安全

漏洞请不要开公开 issue —— 见 [SECURITY.md](SECURITY.md)。

## 许可证

MIT。提交贡献即表示你同意以同一许可证发布。