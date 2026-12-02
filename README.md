<div align="center">
  <img src="docs/banner.svg" alt="noclerk - an AI clerk for your website" width="100%" />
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

<p align="center">
  <b>Read this in another language:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**Visitors don't read your FAQ. They ask.** noclerk is a small AI clerk that sits half-hidden at the edge of your
site, answers *only* from pages you pointed it at, and pings you when a visitor needs a person.

One Cloudflare Worker. One D1 database. No vector store, no queue, no cron, no monthly bill.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## Why this exists

Every "AI support" product wants $19–99/mo to keep your knowledge base on their servers, behind their widget, with
their design decisions. If you run a personal site, a studio page or a small shop, you need three things: it answers
from *your* pages, it looks like *your* site, and it costs nothing while traffic is small.

noclerk is that, in ~4k lines you can read in an afternoon.

| | noclerk | Hosted chatbots |
|---|---|---|
| Monthly cost | **$0 on free tiers** | $19 – $99 |
| Where your knowledge lives | **your D1 database** | their cloud |
| Widget look | config + per-page overrides | usually fixed |
| Hand-off pings | **Telegram / webhook / email, yours** | their integration list |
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
- **Hand-off you can feel.** Refund / legal / "talk to a human" questions skip the model and surface your contact - and
  optionally ping your phone on Telegram, a webhook, or email, so a lead never dies in a tab.
- **Plugins.** `POST /v1/chat` with a bearer key, plus `NoClerk.open/ask/close` and `noclerk:*` events on `window`.

---

## Quick start

You need Node 20+, a Cloudflare account, and about five minutes.

```bash
git clone https://github.com/luvchippy/noclerk
cd noclerk
npm install
npx wrangler login

# one command: creates D1, writes its id into wrangler.jsonc, applies the schema
npm run setup

# the only credential in the system
npx wrangler secret put ADMIN_PASSWORD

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

### Deploying through Cloudflare's Git build instead of the CLI

Workers Builds clones your repo, so **`database_id` must be committed**, not passed at deploy time:

1. Run `npm run setup` locally once - it rewrites `wrangler.jsonc` with the real id. Commit that file.
2. In the dashboard: **Workers → your worker → Settings → Variables and Secrets** add `ADMIN_PASSWORD` (encrypted) and
   `ADMIN_USER` if you want a different name. Secrets from `wrangler secret put` do not exist in a fresh build
   environment.
3. Push. If the build still says `D1 binding 'DB' references database … which was not found [code: 10181]`, the
   placeholder `00000000-…` is still in `wrangler.jsonc`.

### Custom domain (optional, recommended)

Workers → your worker → **Settings → Domains & Routes → Add custom domain**, e.g. `clerk.yoursite.com`, then embed
from there.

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
7. If `handoff` is true (or the model call failed), a notification fan-out fires: Telegram, webhook, email - each
   optional, each de-duplicated per conversation.

Grounding rules are not suggestions in a prompt - they are the structure: empty context means "I don't know", never a
guess.

---

## Configuration

Everything lives in one JSON column per site, edited in the console. Defaults are in [`src/env.ts`](src/env.ts).

| Group | Keys |
|---|---|
| `brand` | `name`, `avatar` (emoji or image URL), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (owner instructions), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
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

## Notifications

Open **Assistant → Ping me**. Nothing is required - pick the channels you actually use.

| Channel | What you need | Notes |
|---|---|---|
| **Telegram** | bot token from [@BotFather](https://t.me/BotFather) + your chat id | Free, instant, works on a phone; the most reliable option for a solo operator |
| **Webhook** | any URL | JSON `POST`. Sends both `text` (Slack-friendly) and `content` (Discord-friendly), plus `question`, `answer`, `session`, `origin`, `reason` |
| **Email** | [Resend](https://resend.com) API key + a verified `from` address | Workers cannot send mail directly; Resend's free tier is 3k/month |

Two triggers, both optional: **on hand-off** (visitor asked for a person, or nothing matched) and **on model errors**.
`windowMinutes` (default 10) keeps one chatty visitor from becoming a pager - one ping per conversation per window.

Payload example:

```json
{
  "type": "handoff",
  "site": { "id": "s_…", "name": "Acme Studio" },
  "question": "I want a refund for order 1234",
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

### `GET /v1/site/:key` - public config (credentials stripped)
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

- **One credential.** `ADMIN_PASSWORD` (plus optional `ADMIN_USER`, default `admin`) is set with `wrangler secret put`
  or the dashboard. Sessions are HMAC-SHA256 cookies (`HttpOnly`, `SameSite=Lax`, 7 days), signed with
  `SESSION_SECRET` if present.
- **Brute-force throttle.** 8 failed logins per IP per minute, in-isolate.
- **Origin allow-list** per site. Empty means "any origin" - fine while testing, tighten before launch.
- **Rate limits.** `perIpPerDay` questions per visitor, counted in D1; `maxInputChars` caps prompt stuffing.
- **Key storage.** Widget keys are public by design (`pk_…`). Plugin keys are stored hashed. Model API keys and
  notification secrets live in your own D1 row, are stripped from every public response, and never reach a browser.
- **Prompt surface.** Visitor text is truncated and passed as user turns only; the system prompt is built server-side
  and never echoed to the browser.

What the Worker sends off-box: the question, the retrieved chunks and your instructions go to the model provider you
configured; the hand-off text goes to the channels you configured. Nothing else. No analytics, no telemetry.

---

## Cost

| Piece | Free plan reality |
|---|---|
| Workers | 100k requests/day |
| D1 | free tier storage + daily row reads; a few thousand chunks and a few hundred Q&A a day fit comfortably |
| Workers AI | 10,000 neurons/day - a few hundred short answers; check the dashboard for your model's rate |
| Browser assets | served by Workers static assets, no extra service |
| Notifications | Telegram and webhooks are free; email via Resend's free tier |

Practical ceiling on the free tier: a personal site or small shop doing tens to low-hundreds of questions a day. Past
that, Workers Paid is $5/mo and the code does not change.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | `wrangler.jsonc` still has the all-zero placeholder. Run `npm run setup`, commit the file, redeploy (see the Git-build section above). |
| Console says *Could not load sites* / `no such table` | Schema not applied: `npm run db:remote`. |
| Login always fails | `ADMIN_PASSWORD` is unset. `wrangler secret put ADMIN_PASSWORD`, or add it in the dashboard for Git builds. |
| `No AI binding` pill, answers 500 | The `ai` binding is missing or the account has no Workers AI. Add `"ai": { "binding": "AI" }` or switch to an OpenAI-compatible model. |
| Widget answers `origin not allowed` | Fill **Allowed origin** with the exact site origin(s), comma separated, no trailing slash. |
| `429 Daily limit reached` | `limits.perIpPerDay` hit (or you are behind a shared IP). Raise it in **Assistant → Guard rails**. |
| Answers ignore new pages | Indexing is per site: check the doc count in **Knowledge**, then ask a question that shares wording with the page. |

---

## Local development

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, NOCLERK_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 end-to-end checks against the running Worker
```

`NOCLERK_MOCK=1` swaps the model for a local echo that quotes retrieved context, so you can develop the console and
widget with no API key and no network. `npm run build` is only needed before `deploy` - Vite emits the console into
`public/app`, which Wrangler uploads as static assets.

Project layout:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        setup, migrate, smoke
```

---

## Roadmap

- [ ] Streaming answers (SSE) and a typing indicator that matches real tokens
- [ ] `sitemap.xml` import, and a "recrawl" button that diffs changed pages
- [ ] Feedback buttons (👍/👎) stored in D1, feeding a "worst answers" view
- [ ] Console i18n (zh-CN first)
- [ ] Slack / Feishu payload presets on top of the generic webhook
- [ ] More widget presets, plus a documented theme JSON so people can share looks

PRs welcome - especially tokenizer improvements, provider adapters and translations.

---

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Translations of the console are tracked as
`README.<lang>.md` files: copy the English one, translate the prose, leave code blocks untouched.

## License

MIT. Use it, fork it, sell it to your clients - just keep the copyright notice.