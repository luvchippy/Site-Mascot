# Docs i18n

The GitHub Pages site (`docs/`) ships one page per language-agnostic HTML file.
English lives directly in the markup; every other language is a dictionary
loaded on demand.

```
docs/index.html                     landing page          (English source)
docs/docs/index.html                docs overview         (English source)
docs/docs/cloudflare-cli.html       CLI deploy guide      (English source)
docs/docs/cloudflare-dashboard.html dashboard deploy guide (English source)
docs/i18n/i18n.js                   runtime: globe button, detection, swapping
docs/i18n/lang.css                  globe button + menu styles
docs/i18n/en.json                   generated key -> English table
docs/i18n/keys.json                 generated key -> page map
docs/i18n/<lang>.js                 translations (the only files taken from PRs)
```

Languages match the READMEs: `en` (default), `zh-CN`, `ja`, `ko`, `es`, `de`,
`pt-BR`.

## How a page switches language

* English is what the HTML says. No dictionary is needed to read the site, and
  it stays readable with JavaScript disabled.
* `i18n.js` records the original text of every marked node at boot, then on a
  language change it imports `./<lang>.js` and swaps the marked nodes.
  Switching back to English restores the original markup byte for byte.
* The choice is remembered in `localStorage` (`site-mascot:lang`) and mirrored
  into the URL as `?lang=`, so a shared link opens in the same language.

## Markup contract

| attribute | use |
| --- | --- |
| `data-i18n="key"` | element contains plain text only |
| `data-i18n-html="key"` | element contains inline markup (`<code>`, `<em>`, `<strong>`, `<a>`, `<br />`) that must survive |
| `data-i18n-content="key"` | `<meta content>` - meta description, Open Graph |
| `data-i18n-alt="key"` | `<img alt>` |
| `data-i18n-title="key"` | `title` attribute |
| `data-i18n-aria-label="key"` | `aria-label` attribute |

A `data-i18n` node must not contain child elements; give it its own element or
use `data-i18n-html`.

## Adding a string

1. Edit the HTML, add the key (prefixes: `home.`, `nav.`, `ov.`, `cli.`, `db.`,
   `side.`).
2. `node scripts/i18n.mjs extract` - regenerates `en.json` and `keys.json`.
3. Translate the new keys into every `docs/i18n/<lang>.js`.
4. `npm run i18n` (= `node scripts/i18n.mjs check`) - fails on missing, unknown
   or empty keys.

Order matters: `check` validates the dictionaries against the current HTML. If
you edit the HTML first, run `extract` before `check`, or the check will report
stale/unknown keys.

## Fallback policy

Every `<lang>.js` must contain every key - a missing key fails the check. When
the English source of an existing key changes, the old translation is retired
and the file is seeded with the new English text, because a stale translation is
worse than an honest untranslated one. The check prints those entries under
`same as English (check on purpose)`; that is a to-do list, not an error.

- `zh-CN` is maintained alongside English in the same change: every key has a
  real Chinese translation.
- `ja`, `ko`, `es`, `de`, `pt-BR` keep their existing translations for all keys
  whose English did not change; keys added or reworded since the last
  translation pass fall back to English until a translator picks them up.

When a new key is not translated yet, the dictionary keeps the English string
and the check prints it under `same as English`. That is a documented fallback,
not a completed translation - **PRs that fill these in are very welcome** (one
dictionary per PR is enough). Please do not mark a locale as translated while it
still contains English fallback values; the check line is the honest status.

The runtime does not depend on that: `i18n.js` already falls back to the
original English markup if a dictionary is missing a key or fails to load.

中文：新增的 key 在其它语言里**未翻译时回退英文**，`npm run i18n` 会把它列在
`same as English` 下——这是「待翻译」，不是「已完成」。欢迎提 PR 补齐任意一种语言；
不要在仍含英文 fallback 时声称该语言已翻译完。

## Translation rules

Translate the prose only. Keep these exactly as they are:

* code, commands, paths, file names, identifiers, URLs, error codes
  (`wrangler.jsonc`, `npm run db:remote`, `10181`, `ADMIN_PASSWORD`);
* Cloudflare dashboard labels (`Storage & Databases`, `D1 SQL Database`,
  `Settings`, `Bindings`, `Variables and Secrets`, `Domains & Routes`) and this
  project's own console labels (`AI providers`, `Mascots`, `Knowledge`,
  `Provider`, `Embed`, `Test`) - the UI is English, so translated labels would
  not match anything on screen;
* quoted console messages, verbatim, with the surrounding explanation
  translated;
* symbols and arrows (`→ ↗ ✓ ● · …`), prices (`$0`, `$19 – $99`), versions
  (`Node.js 20+`), the product name `Site-Mascot`;
* inline tags in `data-i18n-html` values - same tags, sensible order, nothing
  added to plain-text keys.

Write like a developer explaining the deploy to another developer: short
sentences, imperative mood, no machine-translation register, no marketing
filler. Term choice should match the localized `README.<lang>.md` files
(mascot, console, provider, knowledge base, hand-off).