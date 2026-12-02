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
npm run smoke                      # 29 end-to-end checks against the running Worker
npm run typecheck                  # Worker + console (tsc, no emit)
npm run build                      # console → public/app
```

There are two Wrangler configs on purpose:

| File | Used by | Database |
|---|---|---|
| `wrangler.dev.jsonc` | `npm run dev`, `npm run db:local`, CI | simulated local D1, dummy id, `SITEMASCOT_MOCK` model |
| `wrangler.jsonc` | `npm run deploy` | your own D1 - the binding ships commented out |

That is what lets contributors run the whole thing with no Cloudflare account, while operators wire up their own
resources.

## Where things live

| Path | What |
|---|---|
| `src/index.ts` | Hono app, security headers, "no database" guard, static fallback |
| `src/routes/admin.ts` | console API: auth, mascots (sites), providers, docs, FAQ, keys, test bench |
| `src/routes/public.ts` | `/v1/*`: the public chat API, CORS and rate limits |
| `src/routes/embed.ts` | `/e/<key>.js` (config-baked widget) and `/preview` |
| `src/retrieval.ts` | tokenizer (CJK unigrams/bigrams + English stemming), chunker, BM25 |
| `src/chat.ts` | `resolveModel` (provider lookup) and the answer pipeline |
| `src/providers.ts` | Workers AI / OpenAI-compatible / demo |
| `src/notify.ts` | Telegram, webhook, Resend fan-out with per-conversation cooldown |
| `admin/src/` | React console (Vite, no CSS framework), light + dark |
| `public/embed.js` | the widget, one dependency-free file |
| `docs/` | GitHub Pages: landing page and deployment guides |
| `docs/i18n/` | language switcher, one dictionary per README language |
| `scripts/i18n.mjs` | `extract` the English keys, `check` the dictionaries |

## What a good PR looks like

- Worker changes come with a line in `scripts/smoke.mjs` that would have failed before.
- UI changes keep the console dependency-light (no component library, no CSS-in-JS runtime), work in both themes, and
  stay usable at 380px wide.
- Widget changes keep `public/embed.js` dependency-free, must not break when `window.siteMascot` overrides a field, and
  must keep the ASCII-only-with-escapes rule so the file survives any editor.
- Prompt changes explain *why* in the commit message - the grounding rules are the product.

## Translations

The docs site is English in the markup; every other language is one dictionary
in `docs/i18n/`, loaded by the globe button in the header. To add or fix a
string:

```bash
# edit the HTML, add data-i18n="key", then
node scripts/i18n.mjs extract     # regenerate docs/i18n/en.json
node scripts/i18n.mjs check       # every language must cover every key
```

`docs/i18n/README.md` holds the rules: keep code, commands, paths, error codes,
Cloudflare dashboard labels and console labels in English, and translate only
the prose around them. Languages are the same set as the README badges.

## Especially welcome

- Tokenizer improvements (CJK segmentation, synonyms, better stemming).
- Provider adapters that fit the existing OpenAI-compatible path.
- Translations of the console and the docs.
- Mascot presets shared as JSON (palettes, avatars, greetings).

## Not welcome

- Telemetry, analytics, third-party fonts or CDNs in the widget.
- Anything that ships user data to a service the operator did not configure.
- Auto-provisioning: no PR may create Cloudflare resources, bindings, variables or secrets on the operator's behalf.
- New runtime dependencies without a strong reason.

## Security

Please do not open a public issue for a vulnerability - see [SECURITY.md](SECURITY.md).

## License

MIT. By contributing you agree your work is released under the same license.