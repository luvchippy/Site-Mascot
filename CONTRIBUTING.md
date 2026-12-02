# Contributing

Thanks for looking. noclerk is deliberately small - a Worker, a console and one widget file - so most changes stay
readable in a single sitting. Here is how to work on it without fighting the setup.

## Setup

```bash
npm install
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, NOCLERK_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # worker + assets on :8787
```

In another terminal:

```bash
npm run smoke                      # 16 end-to-end checks against the running Worker
npm run typecheck                  # Worker + console (tsc, no emit)
npm run build                      # console → public/app
```

`NOCLERK_MOCK=1` replaces the model with a local stand-in that quotes retrieved context, so you never need an API key
to develop. `npm run deploy` builds first and then ships.

## Where things live

| Path | What |
|---|---|
| `src/index.ts` | Hono app, security headers, static fallback |
| `src/routes/admin.ts` | console API: auth, sites, docs, FAQ, keys, test bench |
| `src/routes/public.ts` | `/v1/*`: the public chat API and its CORS/rate limits |
| `src/routes/embed.ts` | `/e/<key>.js` (config-baked widget) and `/preview` |
| `src/retrieval.ts` | tokenizer, chunker, BM25 ranking, context packing |
| `src/prompt.ts` | system prompt assembly - the grounding rules |
| `src/providers.ts` | Workers AI / OpenAI-compatible / demo |
| `admin/src/` | React console (Vite, no CSS framework) |
| `public/embed.js` | the widget itself, one dependency-free file |

## What a good PR looks like

- Worker changes come with a line in `scripts/smoke.mjs` that would have failed before.
- UI changes keep the console dependency-light (no component library, no CSS-in-JS runtime) and work at 380px wide.
- Widget changes keep `public/embed.js` dependency-free and under ~30 kB unminified, and must not break when
  `window.noclerk` overrides a field.
- Prompt changes explain *why* in the commit message - the grounding rules are the product.

## Especially welcome

- Tokenizer improvements (CJK segmentation, stemming, synonyms).
- Provider adapters that fit the existing OpenAI-compatible path.
- Translations of the console and README.
- Widget presets shared as JSON, so people can copy a look.

## Not welcome

- Telemetry, analytics, third-party fonts or CDNs in the widget.
- Anything that ships user data to a service the operator did not configure.
- New runtime dependencies without a strong reason.

## Security

Please do not open a public issue for a vulnerability - see [SECURITY.md](SECURITY.md).

## License

MIT. By contributing you agree your work is released under the same license.