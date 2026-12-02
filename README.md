<div align="center">
  <img src="docs/banner.svg" alt="noclerk - an AI clerk for your website" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/noclerk/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/luvchippy/noclerk?style=flat-square&color=111" /></a>
  <img alt="license" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="runtime" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="dependencies" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="build" src="https://img.shields.io/badge/build-vite%20%2B%20wrangler-111?style=flat-square" />
</p>

**Visitors don't read your FAQ. They ask.** noclerk is a small AI clerk that sits half-hidden at the edge of your
site, answers *only* from pages you pointed it at, and hands off to your inbox the moment it doesn't know.

One Cloudflare Worker. One D1 database. No vector store, no queue, no cron, no monthly bill.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            └──► Workers AI  or  any OpenAI-compatible model
```

---

## Why this exists

Every "AI support" product wants $19–99/mo to keep your knowledge base on their servers, behind their widget, with
their design decisions. If you run a personal site, a studio page or a small shop, you need three things: it answers
from *your* pages, it looks like *your* site, and it costs nothing while traffic is small.

noclerk is that, in ~2k lines you can read in an afternoon.

| | noclerk | Hosted chatbots |
|---|---|---|
| Monthly cost | **$0 on free tiers** | $19 – $99 |
| Where your knowledge lives | **your D1 database** | their cloud |
| Widget look | config + per-page overrides | usually fixed |
| Plugin surface | **open HTTP API + window events** | vendor SDK |
| Can you read every line? | **yes, MIT** | no |

---

## Screenshots

| Console - assistant & live preview | Widget, opened |
|---|---|
| ![console](docs/console-assistant.png) | ![widget](docs/widget-open.png) |

| Knowledge | Look & feel |
|---|---|
| ![knowledge](docs/console-knowledge.png) | ![look](docs/console-look.png) |

---

## What you get

- **Knowledge from your own pages.** Crawl a URL (one level of same-site links), paste text, or write FAQ pairs.
  Everything is chunked into D1 and ranked with BM25 - no embeddings, no vector database, no per-query cost.
- **Mixed Chinese/English tokenizer.** CJK runs are indexed as unigrams + bigrams, Latin words whole. Chinese
  questions retrieve Chinese pages without pulling in a segmentation library.
- **A half-hidden launcher.** The bubble waits half off-screen and slides out on hover. Side, size, offset, accent,
  avatar, animation, panel width, corner radius, sound, unread badge, "answered from" chips: all config, no rebuild.
- **Auto theme that reads the page, not the OS.** On `auto`, the widget samples your page background brightness, so a
  dark panel never lands on a white site (or the reverse).
- **A real console** at `/app` - password-gated with a Worker secret, HMAC-signed cookie, brute-force throttling.
  Prompt, tone, language, hand-off email, model keys, rate limits, live iframe preview, embed snippet.
- **Hand-off by design.** Refund / legal / "talk to a human" style questions skip the model and surface your email or
  booking link immediately.
- **Plugins.** `POST /v1/chat` with a bearer key, plus `NoClerk.open/ask/close` and `noclerk:*` events on `window`.

---

## Quick start

You need Node 20+, a Cloudflare account, and about five minutes.

```bash
# 1. code
git clone https://github.com/luvchippy/noclerk
cd noclerk
npm install
npx wrangler login

# 2. database (copy the printed id into wrangler.jsonc → database_id)
npx wrangler d1 create noclerk
npx wrangler d1 execute noclerk --remote --file=./migrations/0001_init.sql

# 3. the only credential in the system
npx wrangler secret put ADMIN_PASSWORD

# 4. ship it
npm run deploy
```

Then:

1. Open `https://noclerk.<your-subdomain>.workers.dev/app` and sign in (`admin` + the password you just set).
2. **Websites → New website** - name it, put your domain in *Allowed origin*.
3. **Knowledge** - paste your FAQ, or drop in `https://yoursite.com/faq` and let it crawl 10 pages.
4. **Embed** - copy the one-line snippet into your site before `</body>`.

```html
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### Custom domain (optional, recommended)

```bash
# Workers → your worker → Settings → Domains & Routes → Add custom domain
# e.g. clerk.yoursite.com  → then embed from there
```

### Model choice

| Provider | What to put in the console | Notes |
|---|---|---|
| **Workers AI** (default) | model id, e.g. `@cf/qwen/qwen2.5-7b-instruct` | Uses the `AI` binding already in `wrangler.jsonc`; free neuron allowance per day |
| **OpenAI-compatible** | base URL + key + model | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` is free), DeepSeek, Groq, OpenRouter, local Ollama |

Don't want the `AI` binding? Delete it from `wrangler.jsonc` and use an OpenAI-compatible endpoint instead.

---

## How a question is answered

1. The widget POSTs the last 12 turns to `/v1/chat` with the site's public key.
2. The Worker checks the `Origin` against the site's allow-list, then counts the visitor against the daily cap in D1.
3. Retrieval: query tokens are matched with SQL `LIKE` (cheap coarse filter), then re-ranked with BM25 in JS. Top 6
   chunks are packed into a 6 kB context budget.
4. The prompt is assembled from: built-in rules → your owner instructions → human contact → FAQ pairs → source text.
5. The model answers. If retrieval returned nothing, the answer is forced into your fallback line and the widget shows
   the hand-off card.
6. Both messages are stored in D1 (`messages`), the answer comes back with `sources[]` and a `handoff` flag.

Grounding rules are not suggestions in a prompt - they are the structure: empty context means "I don't know", never a
guess.

---

## Configuration

Everything lives in one JSON column per site, edited in the console. Defaults are in
[`src/env.ts`](src/env.ts).

| Group | Keys |
|---|---|
| `brand` | `name`, `avatar` (emoji or image URL), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (owner instructions), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Per-page overrides

One Worker can serve several looks. Anything you set on `window.noclerk` before the script wins over the saved config:

```html
<script>
  window.noclerk = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## API

### `POST /v1/chat`

```bash
curl https://noclerk.you.workers.dev/v1/chat \
  -H 'content-type: application/json' \
  -H 'authorization: Bearer nc_xxxxxxxxxxxx' \
  -d '{"messages":[{"role":"user","content":"Do you ship to Canada?"}]}'
```

```json
{
  "reply": "Yes - 5 to 7 business days, tracked.",
  "model": "@cf/qwen/qwen2.5-7b-instruct",
  "provider": "workers-ai",
  "sources": [{ "title": "Shipping & returns", "score": 4.12 }],
  "handoff": false,
  "session": "s_ab12cd34"
}
```

- Without a bearer key, send `{"key":"pk_…","messages":[…]}` from a browser instead; the `Origin` allow-list applies.
- API keys are created in **API & plugins**, stored as SHA-256 hashes, and rate-limited per visitor per day.
- Errors are JSON: `{"error":"…"}` with 400 / 401 / 403 / 429 / 502.

### `GET /v1/site/:key` - public config (model credentials stripped)
### `GET /v1/health` - `{"ok":true,"name":"noclerk","version":"0.1.0"}`

### Widget runtime

```js
NoClerk.open(); NoClerk.close(); NoClerk.toggle();
NoClerk.ask('What are your hours?');   // opens + sends
NoClerk.reset();                       // clears the transcript
NoClerk.config();                      // the resolved config
```

Events on `window`: `noclerk:open`, `noclerk:close`, `noclerk:message`, `noclerk:reply`, `noclerk:error`.

---

## Security model

- **One credential.** `ADMIN_PASSWORD` (plus optional `ADMIN_USER`, default `admin`) is set with `wrangler secret put`.
  Sessions are HMAC-SHA256 cookies (`HttpOnly`, `SameSite=Lax`, 7 days), signed with `SESSION_SECRET` if present.
- **Brute-force throttle.** 8 failed logins per IP per minute, in-isolate.
- **Origin allow-list** per site. Empty means "any origin" - fine while testing, tighten before launch.
- **Rate limits.** `perIpPerDay` questions per visitor, counted in D1; `maxInputChars` caps prompt stuffing.
- **Key storage.** Widget keys are public by design (`pk_…`). Plugin keys are stored hashed. Model API keys are stored
  in your own D1 row and never leave the Worker.
- **Prompt surface.** Visitor text is truncated and passed as user turns only; the system prompt is built server-side
  and never echoed to the browser.

What the Worker does send off-box: the question, the retrieved chunks and your instructions - to the model provider you
configured. Nothing else. No analytics, no telemetry.

---

## Cost

| Piece | Free plan reality |
|---|---|
| Workers | 100k requests/day |
| D1 | free tier storage + daily row reads; a few thousand chunks and a few hundred Q&A a day fit comfortably |
| Workers AI | 10,000 neurons/day - a few hundred short answers; check the dashboard for your model's rate |
| Browser assets | served by Workers static assets, no extra service |

Practical ceiling on the free tier: a personal site or small shop doing tens to low-hundreds of questions a day. Past
that, Workers Paid is $5/mo and the code does not change.

---

## Local development

```bash
cp .dev.vars.example .dev.vars     # sets ADMIN_PASSWORD=dev and NOCLERK_MOCK=1
npm run db:local                   # create the schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # end-to-end checks against the running Worker
```

`NOCLERK_MOCK=1` swaps the model for a local echo that quotes retrieved context, so you can develop the console and
widget with no API key and no network. `npm run build` is only needed before `deploy` - Vite emits the console into
`public/app`, which Wrangler uploads as static assets.

Project layout:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        smoke test
```

---

## 中文说明

**noclerk** = 给你网站配一个 AI 前台。访客不用翻 FAQ、不用读文档，直接问，AI 只从你索引过的页面里找答案；
答不上来就把你的邮箱/预约链接递过去。

- 一个 Cloudflare Worker + 一个 D1 数据库，没有向量库、没有队列、没有月费。
- 知识库：贴文本、写 FAQ、或给一个网址自动爬同站页面（默认 10 页）。
- 检索：D1 里存分块，查询时 SQL 粗筛 + BM25 精排，中英混排按「单字 + 二元组」分词。
- 配置台在 `/app`，密码就是你 `wrangler secret put ADMIN_PASSWORD` 设的那个。
- 挂件默认半个身子藏在屏幕边缘，鼠标移上去滑出来；位置、颜色、头像、动效、深浅色都能在控制台调。
- 微信/QQ 群里那种"先看文档"的抱怨，正是它要解决的问题。

---

## Roadmap

- [ ] Streaming answers (SSE) and a typing indicator that matches real tokens
- [ ] `sitemap.xml` import, and a "recrawl" button that diffs changed pages
- [ ] Feedback buttons (👍/👎) stored in D1, feeding a "worst answers" view
- [ ] Forward hand-offs to email / Telegram / Slack webhook
- [ ] Console i18n (zh-CN first)
- [ ] More widget presets, plus a documented theme JSON so people can share looks

PRs welcome - especially tokenizer improvements, provider adapters and translations.

---

## License

MIT. Use it, fork it, sell it to your clients - just keep the copyright notice.