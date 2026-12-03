<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - a mascot concierge for your website" width="100%" />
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

<p align="center">
  <b>Read this in another language:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**Your visitors don't read the manual. They talk to the mascot.** Site-Mascot puts a mascot-shaped concierge in the
corner of your site - half hidden until you hover her - and she answers *only* from the pages you pointed her at.

One Cloudflare Worker. One D1 database. As many mascots, sites and AI providers as you can keep track of.
No vector store, no queue, no monthly bill.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (mascots, pages, FAQ, providers)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

<p align="center">
  <a href="https://luvchippy.github.io/Site-Mascot/docs/"><img alt="Read the deployment docs" src="https://img.shields.io/badge/📘_Deployment_docs-CLI_%2B_dashboard-4f46e5?style=for-the-badge" height="30" /></a>
</p>

---

## Why this exists

Every "AI support" product wants $19-99/mo to keep your knowledge base on their servers, behind their widget, with
their design decisions. If you run a personal site, a studio page or a small shop with a personality, you want three
things: answers from *your* pages, a mascot that looks like *yours*, and no invoice while traffic is small.

| | Site-Mascot | Hosted chatbots |
|---|---|---|
| Monthly cost | **$0 on free tiers** | $19 - $99 |
| Where your knowledge lives | **your D1 database** | their cloud |
| Mascot personality | **per site, fully editable** | usually one voice |
| AI provider | **swap or share, any endpoint** | their choice |
| Hand-off pings | **Telegram / webhook / email, yours** | their integration list |
| Can you read every line? | **yes, MIT** | no |

---

## Screenshots

| Mascots - stacked cards | AI providers |
|---|---|
| ![mascots](docs/console-mascots.png) | ![providers](docs/console-providers.png) |

| Dark mode | The mascot in place |
|---|---|
| ![dark](docs/console-mascots-dark.png) | ![widget](docs/widget-open.png) |

---

## What you get

- **Many mascots, many sites.** Each one has her own name, avatar, accent colour, voice, allowed origin and one line of
  embed code. The console is a stack of cards: mascot → site → brain → snippet.
- **Providers are a list, not a field.** Keep Workers AI plus any OpenAI-compatible endpoint (Zhipu, DeepSeek, Groq,
  OpenRouter, Ollama) side by side, and point each mascot at the one she should use. One key, many mascots.
- **Knowledge she is allowed to use.** Crawl a URL (one level of same-site links), paste text, or write FAQ pairs.
  Chunked into D1 and ranked with BM25 - no embeddings, no vector database, no per-query cost.
- **Mixed Chinese/English tokenizer.** CJK runs are indexed as unigrams + bigrams, Latin words whole with light
  stemming, so a question that says "return" meets a page that says "Returns".
- **The half-hidden launcher.** She waits half off-screen and slides out on hover. Side, size, offset, accent, avatar,
  animation, panel width, corner radius, chime, unread badge: all config, no rebuild.
- **Auto theme that reads the page, not the OS.** On `auto` the widget samples your page background brightness, so a
  dark panel never lands on a white site (or the reverse).
- **A real console** at `/app`, light and dark, English and 简体中文 (🌏 switch), password-gated with a Worker secret.
  The Worker root redirects there; the landing page is at `/welcome.html`.
- **Hand-off you can feel.** Refunds, legal questions, "let me talk to a human": she skips the model, shows your
  contact, and pings Telegram, a webhook or your inbox - de-duplicated per conversation.
- **Plugins.** `POST /v1/chat` with a bearer key, plus `siteMascot.open/ask/close` and `sitemascot:*` events.

---

## Quick start

You create every resource yourself - this repo never touches your Cloudflare account. Expect the very first deploy to
fail (or deploy without a database) and read the error: that is the intended path.

**Full walkthroughs, with outputs and screenshots: [docs site](https://luvchippy.github.io/Site-Mascot/docs/)**

```bash
git clone https://github.com/luvchippy/Site-Mascot
cd Site-Mascot
npm install
npx wrangler login

# 1. your database - copy the id it prints
npx wrangler d1 create site-mascot

# 2. paste that id into wrangler.jsonc and uncomment the "d1_databases" block, then:
npm run db:remote

# 3. the only credential in the system (a SECRET, never in a file)
npx wrangler secret put ADMIN_PASSWORD

# 4. ship
npm run deploy
```

Then open `https://site-mascot.<your-subdomain>.workers.dev/`. **The root path redirects straight to the console at
`/app`** - the marketing page lives at `/welcome.html`. Sign in, add an **AI provider**, create a **mascot**, index her
**knowledge**, and copy the embed snippet.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- CLI path: [`docs/cloudflare-cli.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- Dashboard path (no terminal): [`docs/cloudflare-dashboard.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### Variables and secrets

| Name | Type | Purpose |
|---|---|---|
| `ADMIN_USER` | plain variable | login name, defaults to `admin` |
| `ADMIN_PASSWORD` | **secret** | the only credential; set with `wrangler secret put` or the dashboard |
| `SESSION_SECRET` | secret, optional | keeps sessions valid across a password rotation |

### Model providers

| Kind | What to put in the console | Notes |
|---|---|---|
| **Workers AI** | a `@cf/…` model id, e.g. `@cf/qwen/qwen2.5-7b-instruct` | needs the `ai` binding uncommented; free daily allowance, no key |
| **OpenAI-compatible** | base URL + key + model | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` is free), DeepSeek, Groq, OpenRouter, local Ollama |

---

## How a question is answered

1. The widget POSTs the last 12 turns to `/v1/chat` with the site's public key.
2. The Worker checks `Origin` against the mascot's allow-list, then counts the visitor against the daily cap in D1.
3. Retrieval: query tokens are matched with SQL `LIKE` on `lower(body)` (cheap coarse filter), then re-ranked with BM25
   in JS. Top 6 chunks are packed into a 6 kB context budget.
4. The prompt is assembled from: built-in rules → your owner instructions → human contact → FAQ pairs → source text.
5. The model assigned to that mascot answers. If retrieval found nothing, the answer is forced into your fallback line
   and the widget shows the hand-off card.
6. Both messages land in D1 (`messages`), the response carries `sources[]` and a `handoff` flag.
7. On hand-off (or provider error) notifications fan out: Telegram, webhook, email - each optional, each cooled down
   per conversation.

Grounding rules are not suggestions in a prompt - they are the structure: empty context means "I don't know", never a
guess.

---

## Configuration

Everything lives in one JSON column per mascot, edited in the console. Defaults are in [`src/env.ts`](src/env.ts).

| Group | Keys |
|---|---|
| `brand` | `name`, `avatar` (emoji or image URL), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (owner instructions), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | inline fallback: `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` (used when no shared provider is assigned) |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Per-page overrides

One Worker can serve several looks. Anything you set on `window.siteMascot` before the script wins over the saved
config:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Notifications

Open **Assistant → Ping me**. Nothing is required - pick the channels you actually use.

| Channel | What you need | Notes |
|---|---|---|
| **Telegram** | bot token from [@BotFather](https://t.me/BotFather) + your chat id | free, instant, works on a phone |
| **Webhook** | any URL | JSON `POST`, sends both `text` (Slack) and `content` (Discord) |
| **Email** | [Resend](https://resend.com) API key + verified `from` | Workers cannot send mail directly; free tier is 3k/month |

Two triggers, both optional: **on hand-off** and **on model errors**. `windowMinutes` (default 10) keeps one chatty
visitor from becoming a pager.

```json
{
  "type": "handoff",
  "site": { "id": "s_…", "name": "Acme Studio" },
  "question": "I want a refund for order 1234",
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

- Without a bearer key, send `{"key":"pk_…","messages":[…]}` from a browser; the `Origin` allow-list applies.
- API keys are created in **API & plugins**, stored as SHA-256 hashes, and rate-limited per visitor per day.
- Errors are JSON: `{"error":"…"}` with 400 / 401 / 403 / 429 / 503.

### `GET /v1/site/:key` - public config (credentials stripped)
### `GET /v1/health` - `{"ok":true,"name":"Site-Mascot","version":"0.1.0","database":true,"ai":true}`

### Widget runtime

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');
SiteMascot.reset();
SiteMascot.config();
```

Events on `window`: `sitemascot:open`, `sitemascot:close`, `sitemascot:message`, `sitemascot:reply`,
`sitemascot:error`.

---

## Security model

- **One credential.** `ADMIN_PASSWORD` (+ optional `ADMIN_USER`) is a Worker secret. Sessions are HMAC-SHA256 cookies
  (`HttpOnly`, `SameSite=Lax`, 7 days), signed with `SESSION_SECRET` when present.
- **Brute-force throttle.** 8 failed logins per IP per minute, in-isolate.
- **Origin allow-list** per mascot. Empty means "any origin" - fine while testing, tighten before launch.
- **Rate limits.** `perIpPerDay` questions per visitor in D1; `maxInputChars` caps prompt stuffing.
- **Key storage.** Widget keys are public by design (`pk_…`). Plugin keys are hashed. Model API keys and notification
  secrets live in your D1 row, are stripped from every public response, and never reach a browser.
- **Prompt surface.** Visitor text is truncated and passed as user turns only; the system prompt is built server-side.

What the Worker sends off-box: the question, the retrieved chunks and your instructions to the model provider you
configured; the hand-off text to the channels you configured. Nothing else. No analytics, no telemetry.

---

## Cost

| Piece | Free plan reality |
|---|---|
| Workers | 100k requests/day |
| D1 | free tier storage + daily row reads |
| Workers AI | 10,000 neurons/day (a few hundred short answers) |
| Static assets | served by Workers static assets |
| Notifications | Telegram and webhooks free; email via Resend's free tier |

Practical ceiling: a personal site or small shop doing tens to low-hundreds of questions a day. Past that Workers Paid
is $5/mo and the code does not change.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | You deployed before wiring the binding. Create D1, paste the id, uncomment `d1_databases`, redeploy. |
| Console shows "this Worker has no database yet" | Same cause, caught at runtime instead of build time - the notice links to the docs. |
| `no such table: sites` | Schema not applied: `npm run db:remote`. |
| Login always fails | `ADMIN_PASSWORD` unset. Secret (CLI) or Variables and Secrets (dashboard). |
| `No AI binding` pill | `ai` binding commented out - uncomment it, or use an OpenAI-compatible provider. |
| Answers ignore a page | Not indexed: Knowledge tab → check the doc count, ask a question that shares wording. |
| `origin not allowed` | Fill *Allowed origin* with the exact origin(s), comma separated, no trailing slash. |
| `429 Daily limit reached` | `limits.perIpPerDay` hit - raise it in Assistant → Guard rails. |

---

## Local development

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 end-to-end checks against the running Worker
```

`npm run dev` uses `wrangler.dev.jsonc` (dummy database id, mocked model) so you can click around with no Cloudflare
account. Deploys always read `wrangler.jsonc`.

Project layout:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
docs/           GitHub Pages: landing + deployment guides
migrations/     D1 schema (0001 init, 0002 notify, 0003 providers)
scripts/        migrate, smoke
```

---

## Roadmap

- [ ] Streaming answers (SSE) and a typing indicator that matches real tokens
- [ ] `sitemap.xml` import, plus a "recrawl" button that diffs changed pages
- [ ] Feedback buttons (👍/👎) stored in D1, feeding a "worst answers" view
- [ ] Console i18n (zh-CN first)
- [ ] Mascot presets (avatars, palettes, voices) that people can share as JSON
- [ ] Slack / Feishu payload presets on top of the generic webhook

PRs welcome - especially tokenizer improvements, provider adapters and translations.

---

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Translations of this README live next to it as
`README.<lang>.md`; copy the English one, translate the prose, leave code blocks untouched.

## License

MIT. Use it, fork it, sell it to your clients - just keep the copyright notice.