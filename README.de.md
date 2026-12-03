<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - ein Maskottchen-Concierge für die eigene Website" width="100%" />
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

**Besucher lesen keine Anleitung. Sie sprechen mit dem Maskottchen.** Site-Mascot stellt einen maskottchenförmigen
Concierge in die Ecke der eigenen Website – halb verborgen, bis der Mauszeiger sie findet – und sie antwortet
*ausschließlich* aus den Seiten, auf die sie verwiesen wurde.

Ein Cloudflare Worker. Eine D1-Datenbank. So viele Maskottchen, Websites und KI-Anbieter, wie sich überblicken lassen.
Kein Vector-Store, keine Queue, keine monatliche Rechnung.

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

## Warum es dieses Projekt gibt

Jedes „AI-Support“-Produkt möchte 19–99 $/Monat dafür, dass die eigene Wissensbasis auf seinen Servern liegt, hinter
seinem Widget, mit seinen Designentscheidungen. Wer eine private Website, eine Studio-Seite oder einen kleinen Shop mit
Charakter betreibt, möchte drei Dinge: Antworten aus den *eigenen* Seiten, ein Maskottchen, das wie das *eigene*
aussieht, und keine Rechnung, solange der Traffic klein ist.

| | Site-Mascot | Gehostete Chatbots |
|---|---|---|
| Monatliche Kosten | **0 $ im Free-Tarif** | 19 – 99 $ |
| Wo das Wissen liegt | **die eigene D1-Datenbank** | deren Cloud |
| Maskottchen-Persönlichkeit | **pro Website, vollständig editierbar** | meist eine Stimme |
| KI-Anbieter | **austauschbar oder geteilt, beliebiger Endpoint** | deren Auswahl |
| Übergabe-Pings | **Telegram / Webhook / E-Mail, eigene** | deren Integrationsliste |
| Jede Zeile lesbar? | **ja, MIT** | nein |

---

## Screenshots

| Maskottchen – gestapelte Karten | KI-Anbieter |
|---|---|
| ![Maskottchen](docs/console-mascots.png) | ![Anbieter](docs/console-providers.png) |

| Dunkelmodus | Das Maskottchen im Einsatz |
|---|---|
| ![Dunkelmodus](docs/console-mascots-dark.png) | ![Widget](docs/widget-open.png) |

---

## Was enthalten ist

- **Viele Maskottchen, viele Websites.** Jedes hat einen eigenen Namen, Avatar, Akzentfarbe, Stimme, erlaubten Origin
  und eine Zeile Embed-Code. Die Konsole ist ein Stapel Karten: Maskottchen → Website → Gehirn → Snippet.
- **Anbieter sind eine Liste, kein Feld.** Workers AI und beliebige OpenAI-kompatible Endpoints (Zhipu, DeepSeek, Groq,
  OpenRouter, Ollama) parallel halten und jedes Maskottchen auf den Anbieter zeigen lassen, den sie nutzen soll. Ein Key,
  viele Maskottchen.
- **Wissen, das sie nutzen darf.** Eine URL crawlen (eine Ebene gleichseitiger Links), Text einfügen oder FAQ-Paare
  schreiben. In D1 gechunked und mit BM25 gerankt – keine Embeddings, keine Vektordatenbank, keine Kosten pro Query.
- **Tokenizer für gemischt chinesisch/englisches Material.** CJK-Folgen werden als Unigramme + Bigramme indexiert,
  lateinische Wörter als Ganzes mit leichtem Stemming, sodass eine Frage mit „return“ auf eine Seite mit „Returns“
  trifft.
- **Der halb versteckte Launcher.** Sie wartet halb außerhalb des Bildschirms und gleitet beim Hover heraus. Seite,
  Größe, Offset, Akzent, Avatar, Animation, Panelbreite, Eckenradius, Ton, Ungelesen-Badge: alles Konfiguration, kein
  Rebuild.
- **Automatisches Theme, das die Seite liest, nicht das Betriebssystem.** Bei `auto` tastet das Widget die Helligkeit des
  Seitenhintergrunds ab, damit ein dunkles Panel nie auf einer weißen Website landet (oder umgekehrt).
- **Eine echte Konsole** unter `/app`, hell und dunkel, passwortgeschützt über ein Worker-Secret.
- **Übergabe, die man spürt.** Rückerstattungen, rechtliche Fragen, „ich möchte mit einem Menschen sprechen“: Sie
  überspringt das Modell, zeigt den Kontakt und pingt Telegram, einen Webhook oder das Postfach an – pro Konversation
  dedupliziert.
- **Plugins.** `POST /v1/chat` mit Bearer-Key, dazu `siteMascot.open/ask/close` und `sitemascot:*`-Events.

---

## Schnellstart

Jede Ressource wird selbst angelegt – dieses Repo greift nie auf das Cloudflare-Konto zu. Der allererste Deploy schlägt
erwartungsgemäß fehl (oder deployt ohne Datenbank); die Fehlermeldung lesen: genau das ist der vorgesehene Weg.

**Vollständige Durchläufe, mit Ausgaben und Screenshots: [Docs-Website](https://luvchippy.github.io/Site-Mascot/docs/)**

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

Danach `https://site-mascot.<your-subdomain>.workers.dev/app` öffnen, anmelden, einen **KI-Anbieter** hinzufügen, ein
**Maskottchen** anlegen, deren **Wissen** indexieren und das Embed-Snippet kopieren.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- CLI-Weg: [`docs/cloudflare-cli.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- Dashboard-Weg (ohne Terminal): [`docs/cloudflare-dashboard.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### Variablen und Secrets

| Name | Typ | Zweck |
|---|---|---|
| `ADMIN_USER` | einfache Variable | Login-Name, Standard `admin` |
| `ADMIN_PASSWORD` | **Secret** | die einzige Credential; setzen mit `wrangler secret put` oder im Dashboard |
| `SESSION_SECRET` | Secret, optional | hält Sessions über eine Passwort-Rotation hinweg gültig |

### Modell-Anbieter

| Art | Was in die Konsole gehört | Hinweise |
|---|---|---|
| **Workers AI** | eine Modell-ID `@cf/…`, z. B. `@cf/qwen/qwen2.5-7b-instruct` | erfordert ein entkommentiertes `ai`-Binding; kostenloses Tageskontingent, kein Key |
| **OpenAI-kompatibel** | Basis-URL + Key + Modell | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` ist kostenlos), DeepSeek, Groq, OpenRouter, lokales Ollama |

---

## Wie eine Frage beantwortet wird

1. Das Widget POSTet die letzten 12 Turns mit dem öffentlichen Key der Website an `/v1/chat`.
2. Der Worker prüft den `Origin` gegen die Allow-List des Maskottchens und zählt den Besucher anschließend gegen das
   Tageslimit in D1.
3. Retrieval: Query-Tokens werden per SQL-`LIKE` auf `lower(body)` gematcht (billiger Grobfilter) und danach in JS mit
   BM25 neu gerankt. Die besten 6 Chunks landen in einem Kontextbudget von 6 kB.
4. Der Prompt wird zusammengesetzt aus: eingebaute Regeln → Anweisungen des Betreibers → menschlicher Kontakt →
   FAQ-Paare → Quelltext.
5. Das dem Maskottchen zugewiesene Modell antwortet. Liefert das Retrieval nichts, wird die Antwort auf die
   Fallback-Zeile festgelegt und das Widget zeigt die Übergabekarte.
6. Beide Nachrichten landen in D1 (`messages`), die Antwort trägt `sources[]` und ein `handoff`-Flag.
7. Bei Übergabe (oder Anbieterfehler) werden Benachrichtigungen verteilt: Telegram, Webhook, E-Mail – jeweils optional,
   jeweils pro Konversation abgekühlt.

Grounding-Regeln sind keine Vorschläge in einem Prompt – sie sind die Struktur: leerer Kontext bedeutet „weiß ich
nicht“, niemals eine Vermutung.

---

## Konfiguration

Alles liegt in einer JSON-Spalte pro Maskottchen, bearbeitet in der Konsole. Die Defaults stehen in
[`src/env.ts`](src/env.ts).

| Gruppe | Keys |
|---|---|
| `brand` | `name`, `avatar` (Emoji oder Bild-URL), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (Anweisungen des Betreibers), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | Inline-Fallback: `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` (greift, wenn kein geteilter Anbieter zugewiesen ist) |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Overrides pro Seite

Ein Worker kann mehrere Looks bedienen. Was vor dem Script auf `window.siteMascot` gesetzt wird, schlägt die
gespeicherte Konfiguration:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Benachrichtigungen

**Assistant → Ping me** öffnen. Nichts ist Pflicht – nur die Kanäle wählen, die tatsächlich genutzt werden.

| Kanal | Was benötigt wird | Hinweise |
|---|---|---|
| **Telegram** | Bot-Token von [@BotFather](https://t.me/BotFather) + eigene Chat-ID | kostenlos, sofort, funktioniert auf dem Handy |
| **Webhook** | eine beliebige URL | JSON-`POST`, sendet `text` (Slack) und `content` (Discord) |
| **E-Mail** | [Resend](https://resend.com)-API-Key + verifizierte `from`-Adresse | Workers können keine Mail direkt versenden; der Free-Tarif umfasst 3k/Monat |

Zwei Auslöser, beide optional: **bei Übergabe** und **bei Modellfehlern**. `windowMinutes` (Standard 10) verhindert,
dass ein gesprächiger Besucher zum Pager wird.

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

- Ohne Bearer-Key aus dem Browser `{"key":"pk_…","messages":[…]}` senden; dann greift die `Origin`-Allow-List.
- API-Keys werden unter **API & plugins** erstellt, als SHA-256-Hash gespeichert und pro Besucher und Tag limitiert.
- Fehler sind JSON: `{"error":"…"}` mit 400 / 401 / 403 / 429 / 503.

### `GET /v1/site/:key` – öffentliche Konfiguration (Zugangsdaten entfernt)
### `GET /v1/health` – `{"ok":true,"name":"Site-Mascot","version":"0.2.0","database":true,"ai":true}`

### Widget-Runtime

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');
SiteMascot.reset();
SiteMascot.config();
```

Events auf `window`: `sitemascot:open`, `sitemascot:close`, `sitemascot:message`, `sitemascot:reply`,
`sitemascot:error`.

---

## Sicherheitsmodell

- **Eine einzige Credential.** `ADMIN_PASSWORD` (+ optionales `ADMIN_USER`) ist ein Worker-Secret. Sessions sind
  HMAC-SHA256-Cookies (`HttpOnly`, `SameSite=Lax`, 7 Tage), signiert mit `SESSION_SECRET`, sofern vorhanden.
- **Brute-Force-Drossel.** 8 fehlgeschlagene Logins pro IP und Minute, in-Isolate.
- **Origin-Allow-List** pro Maskottchen. Leer bedeutet „jede Origin“ – beim Testen in Ordnung, vor dem Launch
  verschärfen.
- **Rate Limits.** `perIpPerDay` Fragen pro Besucher in D1; `maxInputChars` deckelt Prompt-Stuffing.
- **Key-Ablage.** Widget-Keys sind konstruktiv öffentlich (`pk_…`). Plugin-Keys liegen gehasht vor. Modell-API-Keys und
  Benachrichtigungs-Secrets liegen in der eigenen D1-Zeile, werden aus jeder öffentlichen Antwort entfernt und erreichen
  nie einen Browser.
- **Prompt-Oberfläche.** Besuchertext wird gekürzt und ausschließlich als User-Turns übergeben; der System-Prompt wird
  serverseitig gebaut.

Was der Worker nach außen gibt: die Frage, die abgerufenen Chunks und die Anweisungen an den konfigurierten
Modellanbieter; den Übergabetext an die konfigurierten Kanäle. Sonst nichts. Keine Analytics, keine Telemetrie.

---

## Kosten

| Baustein | Realität im Free-Plan |
|---|---|
| Workers | 100k Requests/Tag |
| D1 | Speicher und tägliche Row-Reads im Free-Tarif |
| Workers AI | 10.000 Neurons/Tag (ein paar hundert kurze Antworten) |
| Statische Assets | ausgeliefert über Workers Static Assets |
| Benachrichtigungen | Telegram und Webhooks kostenlos; E-Mail über den Free-Tarif von Resend |

Praktische Obergrenze: eine private Website oder ein kleiner Shop mit Dutzenden bis niedrigen Hunderten Fragen pro Tag.
Darüber hinaus kostet Workers Paid 5 $/Monat, und der Code ändert sich nicht.

---

## Fehlerbehebung

| Symptom | Ursache / Lösung |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | Vor dem Verdrahten des Bindings deployt. D1 anlegen, ID einfügen, `d1_databases` entkommentieren, neu deployen. |
| Konsole meldet „this Worker has no database yet“ | Dieselbe Ursache, nur zur Laufzeit statt zur Build-Zeit erkannt – der Hinweis verlinkt auf die Docs. |
| `no such table: sites` | Schema nicht angewendet: `npm run db:remote`. |
| Login schlägt immer fehl | `ADMIN_PASSWORD` nicht gesetzt. Secret (CLI) oder Variables and Secrets (Dashboard). |
| Pill `No AI binding` | `ai`-Binding auskommentiert – entkommentieren oder einen OpenAI-kompatiblen Anbieter nutzen. |
| Antworten ignorieren eine Seite | Nicht indexiert: Tab Knowledge → Doc-Anzahl prüfen, dann eine Frage mit gleichem Wortlaut stellen. |
| `origin not allowed` | *Allowed origin* mit den exakten Origins füllen, kommagetrennt, ohne Slash am Ende. |
| `429 Daily limit reached` | `limits.perIpPerDay` erreicht – in Assistant → Guard rails erhöhen. |

---

## Lokale Entwicklung

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 end-to-end checks against the running Worker
```

`npm run dev` nutzt `wrangler.dev.jsonc` (Dummy-Datenbank-ID, gemocktes Modell), sodass sich ohne Cloudflare-Konto
herumklicken lässt. Deploys lesen immer `wrangler.jsonc`.

Projektstruktur:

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

- [ ] Streaming-Antworten (SSE) und ein Tipp-Indikator, der echten Tokens entspricht
- [ ] `sitemap.xml`-Import plus ein „Recrawl“-Button, der geänderte Seiten diffed
- [ ] Feedback-Buttons (👍/👎), in D1 gespeichert und eine „schlechteste Antworten“-Ansicht speisend
- [ ] Konsolen-i18n (zh-CN zuerst)
- [ ] Maskottchen-Presets (Avatare, Paletten, Stimmen), die sich als JSON teilen lassen
- [ ] Slack-/Feishu-Payload-Presets auf dem generischen Webhook

PRs willkommen – vor allem Verbesserungen am Tokenizer, Anbieter-Adapter und Übersetzungen.

---

## Mitwirken

[CONTRIBUTING.md](CONTRIBUTING.md) und [SECURITY.md](SECURITY.md) lesen. Übersetzungen dieser README liegen daneben als
`README.<lang>.md`; die englische Fassung kopieren, die Prosa übersetzen, Codeblöcke unangetastet lassen.

## Lizenz

MIT. Nutzen, forken, an eigene Kunden verkaufen – nur den Copyright-Hinweis behalten.