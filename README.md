<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - a mascot concierge for your website" width="100%" />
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
  <a href="https://luvchippy.github.io/Site-Mascot/"><img alt="Live demo" src="https://img.shields.io/badge/🌐_Live_demo-luvchippy.github.io%2FSite--Mascot-4ee0c1?style=for-the-badge" height="30" /></a>
  <a href="https://site-mascot.zht93060.workers.dev/app/"><img alt="Live console" src="https://img.shields.io/badge/🖥️_Live_console-site--mascot.workers.dev-4f46e5?style=for-the-badge" height="30" /></a>
</p>

**Give any website a mascot who explains, welcomes and answers - one LLM key, one Cloudflare Worker, no monthly bill.**
Site-Mascot puts a half-hidden AI concierge in the corner of your site. She answers *only* from the pages you pointed
her at, cites them, and pings you on Telegram the moment someone needs a human. She is a character, not a chat bubble:
name, avatar, colours, voice and behaviour are yours.

One Cloudflare Worker. Your own D1 database. As many mascots, sites and AI providers as you can keep track of.
No vector store, no queue, no subscription.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (mascots, pages, FAQ, providers, messages)
                                             │
                                             ├──► BM25 retrieval (JS, in-Worker) → cited sources
                                             ├──► Workers AI  or  any OpenAI-compatible model
                                             └──► Telegram / webhook / email on hand-off
```

- Intro page: <https://luvchippy.github.io/Site-Mascot/> (301 to `github.923577.xyz`, by design)
- Live console: <https://site-mascot.zht93060.workers.dev/app/>
- Deployment docs: <https://luvchippy.github.io/Site-Mascot/docs/>

---

## Deploy in 30 seconds

### One click

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/luvchippy/Site-Mascot)

The button forks the repository into your GitHub account, lets you connect a Cloudflare account, creates the D1
database named `site-mascot` for you, builds and deploys the Worker, and prompts for `ADMIN_PASSWORD` - the only
credential in the system. Nothing else to configure.

> **You need a GitHub account for this route.** The button forks the repo; there is no terminal and no local install,
> but a GitHub login is unavoidable. Everything after the fork happens in the Cloudflare dashboard.

### Or three commands

```bash
git clone https://github.com/luvchippy/Site-Mascot
cd Site-Mascot
npm i
npx wrangler login                 # once, unless you export CLOUDFLARE_API_TOKEN
npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```

- **D1 is created for you.** `npm run deploy` runs `scripts/setup-cloudflare.mjs`, which finds or creates the
  `site-mascot` database, writes its `database_id` back into `wrangler.jsonc`, applies `migrations/all.sql`, and
  confirms `ADMIN_USER=admin`. The repo ships **without** a `database_id`; the id is account-specific and filled in
  on deploy.
- **No API token? Fine.** Wrangler 4.45+ auto-provisions and binds the D1 database when no id is present.
- **Tables are automatic.** Even if the database is empty, the Worker creates every table on the first request
  (`src/schema.ts` + `migrations/all.sql`). **You never run SQL by hand.**
- **`ADMIN_USER=admin`** is already declared in `wrangler.jsonc` → `vars`.

`npm run deploy` is exactly `npm run build && wrangler deploy` - the `prebuild` hook runs
`scripts/setup-cloudflare.mjs` first, so the database exists before Wrangler looks for it.

### Visitors can show her a picture

Assign a provider that declares the **Image input** capability (Claude, GPT-4o/4.1, any vision
model) and the widget grows a camera button. A visitor attaches a screenshot, asks "why does this
error appear?", and the mascot answers with the page content *and* the picture in view.

Storage is deliberately boring: the image is base64 in **D1**, capped at ~450 KB after the widget
downscales it, and it is **deleted when the conversation closes**, or swept 30 minutes later at the
latest. No R2 bucket to enable, no KV namespace to create, nothing extra to bind - the whole point
is that a one-click deploy stays a one-click deploy. If you outgrow that (big photos, long
retention), R2 is the upgrade path: swap `src/db.ts`'s upload helpers for R2 calls.

### Or connect the repo in the Cloudflare dashboard (Workers Builds)

If you would rather push to GitHub and let Cloudflare build, connect the repository in
**Workers & Pages → Create → Connect to Git** and use:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Every push to the branch then builds and deploys. The D1 database is created by the build step
(`scripts/setup-cloudflare.mjs`, which uses the build's `CLOUDFLARE_API_TOKEN`) or, if the build token is not allowed to
create databases, by Wrangler's own auto-provisioning.

> **One permission to check.** Workers Builds tokens ship with Workers/KV/R2 permissions by default; **D1 is not in that
> list**. If the first build fails on the database binding, open the build configuration's API token and add
> **D1: Edit**, or create the database once by hand (Dashboard → Storage & Databases → D1 → Create → `site-mascot`,
> then Workers → this Worker → Settings → Bindings → add D1 as `DB`) and redeploy. The Worker creates every table
> itself on the next request, so either way you never run SQL.

---

## What happens after you deploy

1. Open `https://<your-worker>.workers.dev/`. The root path 302s to `/app/`.
2. **Welcome.** On the very first visit `/app/` shows a 30-second intro - what the mascot does, the three steps to make
   her talk. It is skipped once you have seen it (or with *Skip the intro*).
3. **Deployment check.** Until `ADMIN_PASSWORD` is set, `/app/` shows a bilingual *Deployment check / 部署自检* page.
   It reports four things - **D1 database**, **Database schema**, **ADMIN_USER**, **ADMIN_PASSWORD** - and gives you
   both ways to set the password (Cloudflare dashboard → *Variables and Secrets*, or
   `npx wrangler secret put ADMIN_PASSWORD`). It re-checks every 5 seconds, then moves you to the login screen the
   moment the secret exists.
4. **Sign in** with `admin` and that password.
5. **Add a mascot** - name, avatar, accent colour, allowed origin. Copy her one-line embed later.
6. **Add an AI provider** in the console (*AI providers*) - pick a preset, paste the key. Model keys are **not**
   Worker variables: they are stored in your D1, edit them without a redeploy.
7. **Teach her** - crawl a URL, paste text, or write FAQ pairs.
8. **Paste one line** into your site:

   ```html
   <script src="https://<your-worker>.workers.dev/e/pk_xxxxxxxx.js" async></script>
   ```

The marketing page stays at `/welcome`; `/` always goes to the console.

---

## Why this is not another chatbot

| | Site-Mascot | Hosted chatbot |
|---|---|---|
| Monthly cost | **$0 on free tiers** | $19 - $99 |
| Where your knowledge lives | **your D1 database** | their cloud |
| Answers | **retrieved from your pages, with sources cited** | one-shot prompt, no provenance |
| Personality | **per mascot: name, avatar, palette, voice, rules** | one brand voice |
| Languages | **answers in the visitor's language, mixed CJK/Latin retrieval** | often English-first |
| Sites | **many mascots, many origins, one Worker** | per-seat pricing |
| Hand-off | **Telegram / webhook / email (Resend), yours** | their integration list |
| Your data | **visible in the console and in your own D1** | their dashboard |
| Can you read every line? | **yes, MIT** | no |

Concretely:

- **Knowledge retrieval, not vibes.** Pages are crawled, chunked and ranked with BM25 inside the Worker. Top chunks
  are packed into a fixed prompt budget, and the reply carries `sources[]` so the widget can show *where* an answer
  came from. Empty context means "I don't know" - the model is never asked to guess.
- **Source citations.** `sources[]` is part of the `/v1/chat` response and of the widget UI.
- **Bilingual by construction.** CJK is indexed as unigrams + bigrams, Latin words with light stemming, so "return"
  meets "Returns". The mascot answers in the visitor's language unless you pin one.
- **Many mascots, many sites.** Each one has her own allowed origin and embed key; one Worker and one D1 serve all of
  them.
- **Hand-off you can feel.** Refunds, legal questions, "let me talk to a human": she skips the model, shows your
  contact, and pings Telegram, a webhook, email via Resend - de-duplicated per conversation.
- **Your own data.** Mascots, indexed pages, FAQs, providers and usage are all in your D1, browsable from the console;
  open the Cloudflare D1 console when you want raw rows.
- **No monthly bill.** Workers, D1 and Workers AI all have free allowances. Past them, Workers Paid is $5/mo.
- **MIT.** Fork it, self-host it, read every line.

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

- **Many mascots, many sites.** Each one has her own name, avatar, accent colour, voice, allowed origin and one line
  of embed code. The console is a stack of cards: mascot → site → brain → snippet.
- **Providers are a list, not a field.** Keep Workers AI plus any OpenAI-compatible endpoint (Zhipu GLM, DeepSeek,
  OpenAI, Groq, OpenRouter, Ollama) side by side, and point each mascot at the one she should use. One key, many
  mascots.
- **Knowledge she is allowed to use.** Crawl a URL (one level of same-site links), paste text, or write FAQ pairs.
  Chunked into D1 and ranked with BM25 - no vector database, no per-query cost. When the Workers AI binding is
  present, chunks are also embedded with `@cf/baai/bge-m3` and chat uses hybrid BM25 + cosine retrieval (RRF).
- **Mixed Chinese/English tokenizer.** CJK runs are indexed as unigrams + bigrams, Latin words whole with light
  stemming.
- **The half-hidden launcher.** She waits half off-screen and slides out on hover. Side, size, offset, accent, avatar,
  animation, panel width, corner radius, chime, unread badge: all config, no rebuild.
- **Auto theme that reads the page, not the OS.** On `auto` the widget samples your page background brightness, so a
  dark panel never lands on a white site (or the reverse).
- **A real console** at `/app`, light and dark, English and 简体中文 (🌏 switch), password-gated with a Worker secret.
  Wide screens use the full width; phones get a top tab bar and a first-run hero card.
- **First-run guidance.** A hero card on an empty console walks you through provider → mascot → knowledge → embed.
- **Hand-off you can feel.** Refunds, legal questions, "let me talk to a human": she skips the model, shows your
  contact, and pings Telegram, a webhook or your inbox - de-duplicated per conversation.
- **Plugins.** `POST /v1/chat` with a bearer key, plus `siteMascot.open/ask/close` and `sitemascot:*` events.

### 0.3 - questions worth a look, and what the model actually costs

Two new console tabs (and a workspace **Usage** page) turn a live mascot into something you can operate:

- **Questions.** Every chat that *missed the knowledge base* or *triggered a hand-off* is saved to the `questions`
  table, grouped by normalised text with a repeat count. Open a mascot's **Questions** tab to star, resolve, delete, or
  search them; this is the list to fix your FAQ or knowledge base from.
- **Usage.** Every model call writes one `model_usage` row with token counts (provider-reported, or estimated for the
  mock), latency, success/failure, model and provider. The mascot's **Usage** tab, and the workspace **Usage** page in
  the sidebar, break the last 14 days down by day, model and provider.
- **Visitors.** Every visitor conversation is kept in the `messages` table and listed in a mascot's **Visitors** tab, newest first, expandable to the full transcript with the sources each answer used, and deletable one by one.
- **Provider form.** Name, Base URL, key and model id are the only visible fields. **Fetch models** asks the endpoint for its model list (`GET {base}/v1/models`, or `{base}/models` when the Base URL already ends in `/v1` or `/v4`) and lets you pick one. Everything else - optional temperature (off by default, because many reasoning models reject it), max answer tokens, image capability, a custom chat path ("Route path") and a custom model-list path - lives under **Advanced settings**.
- **Knowledge files.** The Sources card has a drop zone: pick or drop text, Markdown, JSON and CSV/TSV files. CSV/TSV rows are flattened into readable `column: value` lines before indexing.
- **Chinese by default.** A fresh mascot answers in Simplified Chinese and the whole widget dialog (title, greeting, placeholder, buttons, errors, footer) is in Chinese. The console's **Look & feel** and **Assistant** tabs have a **Dialog language** option to switch to English or "match the visitor". Existing sites stored with the old English defaults switch to Chinese automatically without touching D1.
- **Widget stacking & spacing.** The widget host now carries the top-level stacking context (`z-index:2147483000`), so page elements can no longer paint over the panel and swallow clicks; the dialog keeps a 16px gap from the page edge.
- **One navigation.** The sidebar is the only navigation: Assistant, Questions, Usage, Visitors, Look & feel, Knowledge, FAQ, Provider, Embed, API & plugins - the in-page tab strip was removed so options are not duplicated.
- **Semantic search (RAG).** Every chunk is embedded when a document is added (crawled pages, files and pasted text alike); chat fuses BM25 with cosine similarity (Reciprocal Rank Fusion), so a Chinese question can find an English page and synonyms work. Vectors live in D1 (`chunks.embedding`, `migrations/0008_embeddings.sql`) - no vector database. The embedding backend is configurable per mascot (`migrations/0010_embedding_configs.sql`): **Workers AI (free)** with `@cf/baai/bge-m3` by default, or your own OpenAI-compatible `/v1/embeddings` endpoint (Base URL, model id, key, auth header, path). The Knowledge tab shows `embedded / total`, saves the backend, can test it, (re)generate vectors for older documents, and try the hybrid retrieval for a question without spending model tokens. Without an embedding backend it silently falls back to BM25.
- **Workers AI provider preset.** **Cloudflare Workers AI** is the first entry under Add a provider and needs no URL or key. **Fetch models** returns a built-in catalogue of 19 Workers AI chat models (default `@cf/zai-org/glm-4.7-flash`). Reasoning models that return an empty answer (content: null after spending the budget on reasoning) are retried once with thinking disabled.
- **Custom auth header.** Advanced settings has an **Auth header** field for gateways that do not use `Authorization: Bearer` (value e.g. `api-key`). OpenAI and Dots are not in the preset list: add them with **Other / custom endpoint**. For Dots use Base URL `https://note3-prev-api.askdiandian.com/v1`, model id `dots3-note-prev` and Auth header `api-key` (the gateway has no public model list; see `HANDOFF.md`).
- **Dialog defaults follow the language.** The Assistant form shows the Chinese defaults when the dialog language is Simplified Chinese (and English defaults for English), and switching the language rewrites the default-valued fields at once; custom text is never touched.
- No background jobs and no extra bindings: both tables are in `migrations/all.sql` and the Worker self-heals them on
  the first request, like every other table.

---

## Bindings and variables

| Name | Type | Where it comes from | Purpose |
|---|---|---|---|
| `DB` | D1 binding | auto-created by `npm run deploy` / Wrangler 4.45+; id written into `wrangler.jsonc` | mascots, pages, FAQ, providers, messages, usage |
| `ASSETS` | static assets binding | `wrangler.jsonc` → `assets` | intro page, console, `embed.js` |
| `AI` | Workers AI binding, optional | enabled in `wrangler.jsonc` by default | free daily allowance, no key |
| `ADMIN_USER` | plain variable | `wrangler.jsonc` → `vars`, already `admin` | console login name |
| `ADMIN_PASSWORD` | **secret (required)** | `npx wrangler secret put ADMIN_PASSWORD` or dashboard → Variables and Secrets | the only credential you must set |
| `SESSION_SECRET` | secret, optional | `npx wrangler secret put SESSION_SECRET` | keeps sessions valid across a password rotation; falls back to `ADMIN_PASSWORD` |

Model API keys are **not** Worker variables: add them under **AI providers** in the console. They are stored in D1,
stripped from every public response, and never reach a browser.

### Model providers

| Kind | What to put in the console | Notes |
|---|---|---|
| **Workers AI** | a `@cf/…` model id, e.g. `@cf/zai-org/glm-4.7-flash` | uses the `ai` binding (enabled by default); free daily allowance, no key |
| **OpenAI-compatible** | base URL + key + model | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` is free with a key), DeepSeek, OpenAI, Groq, OpenRouter, local Ollama |

New to LLM keys? Start with Zhipu `glm-4-flash` (free with a key) or Workers AI (free allowance, no key at all).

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
  "model": "@cf/zai-org/glm-4.7-flash",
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

### `GET /api/setup` - the deployment check

No auth, no secrets. The console calls it on boot to decide whether to show the deployment check page or the login
form. Response shape:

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

`missing` currently only ever contains `ADMIN_PASSWORD`. There is no per-variable dump in this response.

### `GET /v1/health` - `{"ok":true,"name":"Site-Mascot","version":"0.3.4","database":true,"ai":true}`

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

## FAQ

**Login always fails?** `ADMIN_PASSWORD` is not set, or you typed a different value. Open the deployment check page at
`/app/`: it tells you whether the secret is visible to the Worker and links both ways to set it. If you just set it,
wait for the 5-second re-check or reload.

**I rebound the D1 database and the console now shows errors.** An empty or re-created database is fine now: the
Worker creates the schema on the next request, and the deployment check reports *Database schema* state. Reload once;
if it still complains, run `npm run deploy` again (it re-applies `migrations/all.sql`).

**How do I switch models?** Console → **AI providers** → edit the provider, or add a second one and assign it to the
mascot under **Provider**. No redeploy, no Worker variable.

**What does it cost?** Free tiers cover a personal site or small shop. A heavy day with a free model costs nothing;
paid models cost whatever the provider charges per token. Workers Paid is $5/mo only if you outgrow the free plan.

**Can I run it without any Cloudflare account?** Yes for development: `npm run dev` uses `wrangler.dev.jsonc` with a
simulated local D1 and a mocked model. Deploys always read `wrangler.jsonc`.

**Where is the D1 `database_id`?** Not in the repo on purpose. `npm run deploy` writes it into `wrangler.jsonc`; with
no id, Wrangler 4.45+ provisions the database itself.

---

## Local development

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # end-to-end checks against the running Worker
```

`npm run dev` uses `wrangler.dev.jsonc` (dummy database id, mocked model) so you can click around with no Cloudflare
account. Deploys always read `wrangler.jsonc`.

Project layout:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify, schema
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
docs/           GitHub Pages: landing + deployment guides
migrations/     D1 schema (0001 init, 0002 notify, 0003 providers, 0005 uploads, 0006 questions & usage, all.sql)
scripts/        setup-cloudflare, migrate, smoke, i18n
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