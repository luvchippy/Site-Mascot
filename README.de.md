<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - ein KI-Assistent für deine Website" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="Sterne" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
  <img alt="Lizenz" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="Runtime" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="Runtime-Abhängigkeiten" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="Build" src="https://img.shields.io/badge/build-vite%20%2B%20wrangler-111?style=flat-square" />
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
  <b>In einer anderen Sprache lesen:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**Besucher lesen deine FAQ nicht. Sie fragen.** Site-Mascot ist ein kleiner KI-Assistent, der halb versteckt am Rand
deiner Website sitzt, *ausschließlich* aus den Seiten antwortet, auf die du ihn zeigst, und dich anpingt, wenn ein
Besucher einen Menschen braucht.

Ein Cloudflare Worker. Eine D1-Datenbank. Kein Vector Store, keine Queue, kein Cron, keine Monatsrechnung.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## Warum es das gibt

Jedes „AI-Support“-Produkt will $19–99/Monat, damit deine Wissensbasis auf seinen Servern liegt, hinter seinem
Widget, mit seinen Designentscheidungen. Wer eine persönliche Website, eine Studio-Seite oder einen kleinen Shop
betreibt, braucht drei Dinge: Antworten aus *deinen* Seiten, ein Aussehen wie *deine* Seite und null Kosten, solange
der Traffic klein ist.

Site-Mascot ist genau das, in rund 4k Zeilen, die an einem Nachmittag lesbar sind.

| | Site-Mascot | Gehostete Chatbots |
|---|---|---|
| Monatliche Kosten | **$0 im Free-Tier** | $19 – $99 |
| Wo dein Wissen liegt | **deine D1-Datenbank** | deren Cloud |
| Widget-Optik | Konfiguration + Overrides pro Seite | meist fest verdrahtet |
| Weiterleitungs-Pings | **Telegram / Webhook / E-Mail, deine eigenen** | deren Integrationsliste |
| Plugin-Oberfläche | **offene HTTP-API + window-Events** | Vendor-SDK |
| Jede Zeile lesbar? | **ja, MIT** | nein |

---

## Screenshots

| Konsole – Assistent & Live-Vorschau | Widget, geöffnet |
|---|---|
| ![Konsole](docs/console-assistant.png) | ![Widget](docs/widget-open.png) |

| Wissen | Erscheinungsbild |
|---|---|
| ![Wissen](docs/console-knowledge.png) | ![Erscheinungsbild](docs/console-look.png) |

---

## Was du bekommst

- **Wissen aus deinen eigenen Seiten.** Eine URL crawlen (eine Ebene gleichseitiger Links), Text einfügen oder
  FAQ-Paare schreiben. Alles wird in D1 zerlegt und mit BM25 gerankt – keine Embeddings, keine Vektordatenbank,
  keine Kosten pro Anfrage.
- **Tokenizer für gemischtes Chinesisch/Englisch.** CJK-Folgen werden als Unigramme + Bigramme indexiert, lateinische
  Wörter als Ganzes. Chinesische Fragen finden chinesische Seiten, ohne dass eine Segmentierungsbibliothek nötig wird.
- **Ein halb versteckter Launcher.** Die Blase wartet halb außerhalb des Bildschirms und gleitet beim Hover heraus.
  Seite, Größe, Offset, Akzent, Avatar, Animation, Panelbreite, Eckenradius, Sound, Ungelesen-Badge,
  „beantwortet aus“-Chips: alles Konfiguration, kein Rebuild.
- **Auto-Theme, das die Seite liest, nicht das Betriebssystem.** Bei `auto` tastet das Widget die Helligkeit des
  Seitenhintergrunds ab, damit ein dunkles Panel nie auf einer weißen Seite landet (oder umgekehrt).
- **Eine echte Konsole** unter `/app` – passwortgeschützt per Worker-Secret, HMAC-signiertem Cookie und
  Brute-Force-Drosselung. Prompt, Tonalität, Sprache, Weiterleitungs-Mail, Modell-Keys, Rate Limits, Live-Iframe-
  Vorschau, Embed-Snippet.
- **Weiterleitung, die man spürt.** Fragen zu Rückerstattung / Recht / „mit einem Menschen sprechen“ überspringen das
  Modell und zeigen deinen Kontakt – und pingen optional dein Handy per Telegram, Webhook oder E-Mail an, damit kein
  Lead in einem Tab verendet.
- **Plugins.** `POST /v1/chat` mit Bearer-Key, dazu `SiteMascot.open/ask/close` und `Site-Mascot:*`-Events auf `window`.

---

## Schnellstart

Nötig sind Node 20+, ein Cloudflare-Konto und etwa fünf Minuten.

```bash
git clone https://github.com/luvchippy/Site-Mascot
cd Site-Mascot
npm install
npx wrangler login

# one command: creates D1, writes its id into wrangler.jsonc, applies the schema
npm run setup

# the only credential in the system
npx wrangler secret put ADMIN_PASSWORD

npm run deploy
```

Dann:

1. `https://site-mascot.<your-subdomain>.workers.dev/app` öffnen und anmelden (`admin` + das gerade gesetzte Passwort).
2. **Websites → New website** – Namen vergeben, Domain in *Allowed origin* eintragen.
3. **Knowledge** – FAQ einfügen oder `https://yoursite.com/faq` angeben und 10 Seiten crawlen lassen.
4. **Embed** – das Einzeilen-Snippet vor `</body>` in die eigene Seite kopieren.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### Deployment über Cloudflares Git-Build statt über die CLI

Workers Builds klont dein Repo, deshalb **muss `database_id` committet sein**, nicht erst beim Deploy übergeben werden:

1. `npm run setup` einmal lokal ausführen – es schreibt die echte ID in `wrangler.jsonc`. Diese Datei committen.
2. Im Dashboard: **Workers → your worker → Settings → Variables and Secrets** `ADMIN_PASSWORD` (verschlüsselt) und
   `ADMIN_USER` hinzufügen, falls ein anderer Name gewünscht ist. Secrets aus `wrangler secret put` existieren in
   einer frischen Build-Umgebung nicht.
3. Pushen. Meldet der Build weiterhin `D1 binding 'DB' references database … which was not found [code: 10181]`,
   steht der Platzhalter `00000000-…` noch in `wrangler.jsonc`.

### Eigene Domain (optional, empfohlen)

Workers → your worker → **Settings → Domains & Routes → Add custom domain**, z. B. `clerk.yoursite.com`, und von dort
aus einbetten.

### Modellwahl

| Anbieter | Was in die Konsole gehört | Hinweise |
|---|---|---|
| **Workers AI** (Standard) | Modell-ID, z. B. `@cf/qwen/qwen2.5-7b-instruct` | Nutzt das in `wrangler.jsonc` bereits vorhandene `AI`-Binding; kostenloses Neuron-Kontingent pro Tag |
| **OpenAI-kompatibel** | Basis-URL + Key + Modell | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` ist kostenlos), DeepSeek, Groq, OpenRouter, lokales Ollama |

Kein `AI`-Binding gewünscht? Aus `wrangler.jsonc` löschen und stattdessen einen OpenAI-kompatiblen Endpoint nutzen.

---

## Wie eine Frage beantwortet wird

1. Das Widget POSTet die letzten 12 Turns mit dem öffentlichen Key der Site an `/v1/chat`.
2. Der Worker prüft den `Origin` gegen die Allow-List der Site und zählt den Besucher dann gegen das Tageslimit in D1.
3. Retrieval: Query-Tokens werden per SQL-`LIKE` gematcht (billiger Grobfilter), danach in JS mit BM25 neu gerankt.
   Die besten 6 Chunks werden in ein Kontextbudget von 6 kB gepackt.
4. Der Prompt wird zusammengesetzt aus: eingebaute Regeln → deine Owner-Instruktionen → menschlicher Kontakt →
   FAQ-Paare → Quelltext.
5. Das Modell antwortet. Liefert das Retrieval nichts, wird die Antwort auf deine Fallback-Zeile festgelegt und das
   Widget zeigt die Weiterleitungskarte.
6. Beide Nachrichten werden in D1 (`messages`) gespeichert, die Antwort kommt mit `sources[]` und einem
   `handoff`-Flag zurück.
7. Ist `handoff` true (oder ist der Modellaufruf gescheitert), läuft ein Benachrichtigungs-Fan-out: Telegram, Webhook,
   E-Mail – jeweils optional, jeweils pro Konversation dedupliziert.

Grounding-Regeln sind keine Vorschläge in einem Prompt – sie sind die Struktur: leerer Kontext heißt „weiß ich
nicht“, niemals eine Vermutung.

---

## Konfiguration

Alles liegt in einer JSON-Spalte pro Site, bearbeitet in der Konsole. Die Defaults stehen in [`src/env.ts`](src/env.ts).

| Gruppe | Keys |
|---|---|
| `brand` | `name`, `avatar` (Emoji oder Bild-URL), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (Owner-Instruktionen), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Overrides pro Seite

Ein Worker kann mehrere Looks ausliefern. Was vor dem Script auf `window.siteMascot` gesetzt wird, gewinnt gegen die
gespeicherte Konfiguration:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Benachrichtigungen

**Assistant → Ping me** öffnen. Nichts davon ist Pflicht – die Kanäle nehmen, die tatsächlich genutzt werden.

| Kanal | Was nötig ist | Hinweise |
|---|---|---|
| **Telegram** | Bot-Token von [@BotFather](https://t.me/BotFather) + eigene Chat-ID | Kostenlos, sofort, funktioniert am Handy; die zuverlässigste Option für Einzelbetreiber |
| **Webhook** | eine beliebige URL | JSON-`POST`. Sendet `text` (Slack-freundlich) und `content` (Discord-freundlich), dazu `question`, `answer`, `session`, `origin`, `reason` |
| **E-Mail** | [Resend](https://resend.com)-API-Key + eine verifizierte `from`-Adresse | Worker können keine Mail direkt versenden; Resends Free-Tier sind 3k/Monat |

Zwei Auslöser, beide optional: **bei Weiterleitung** (Besucher verlangte einen Menschen, oder nichts passte) und
**bei Modellfehlern**. `windowMinutes` (Default 10) verhindert, dass ein gesprächiger Besucher zum Pager wird – ein
Ping pro Konversation und Zeitfenster.

Payload-Beispiel:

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

- Ohne Bearer-Key stattdessen aus dem Browser `{"key":"pk_…","messages":[…]}` senden; dann greift die
  `Origin`-Allow-List.
- API-Keys werden in **API & plugins** erstellt, als SHA-256-Hashes gespeichert und pro Besucher und Tag limitiert.
- Fehler sind JSON: `{"error":"…"}` mit 400 / 401 / 403 / 429 / 502.

### `GET /v1/site/:key` – öffentliche Konfiguration (Zugangsdaten entfernt)
### `GET /v1/health` – `{"ok":true,"name": "site-mascot","version":"0.1.0"}`

### Widget-Runtime

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');   // opens + sends
SiteMascot.reset();                       // clears the transcript
SiteMascot.config();                      // the resolved config
```

Events auf `window`: `Site-Mascot:open`, `Site-Mascot:close`, `Site-Mascot:message`, `Site-Mascot:reply`, `Site-Mascot:error`.

---

## Sicherheitsmodell

- **Ein einziges Credential.** `ADMIN_PASSWORD` (plus optionalem `ADMIN_USER`, Default `admin`) wird per
  `wrangler secret put` oder im Dashboard gesetzt. Sessions sind HMAC-SHA256-Cookies (`HttpOnly`, `SameSite=Lax`,
  7 Tage), signiert mit `SESSION_SECRET`, falls vorhanden.
- **Brute-Force-Drossel.** 8 fehlgeschlagene Logins pro IP und Minute, in-isolate.
- **Origin-Allow-List** pro Site. Leer bedeutet „jede Origin“ – okay beim Testen, vor dem Launch verschärfen.
- **Rate Limits.** `perIpPerDay` Fragen pro Besucher, in D1 gezählt; `maxInputChars` deckelt Prompt-Stuffing.
- **Key-Speicherung.** Widget-Keys sind konstruktiv öffentlich (`pk_…`). Plugin-Keys liegen gehasht. Modell-API-Keys
  und Benachrichtigungs-Secrets liegen in der eigenen D1-Zeile, werden aus jeder öffentlichen Antwort entfernt und
  erreichen nie einen Browser.
- **Prompt-Oberfläche.** Besuchertext wird gekürzt und ausschließlich als User-Turn übergeben; der System-Prompt wird
  serverseitig gebaut und nie an den Browser zurückgegeben.

Was der Worker nach außen gibt: die Frage, die abgerufenen Chunks und deine Instruktionen gehen an den konfigurierten
Modellanbieter; der Weiterleitungstext geht an die konfigurierten Kanäle. Sonst nichts. Keine Analytics, keine
Telemetrie.

---

## Kosten

| Baustein | Realität im Free-Plan |
|---|---|
| Workers | 100k Requests/Tag |
| D1 | Storage + tägliche Row-Reads im Free-Tier; ein paar tausend Chunks und ein paar hundert Q&A pro Tag passen bequem |
| Workers AI | 10.000 Neurons/Tag – ein paar hundert kurze Antworten; die Rate des eigenen Modells steht im Dashboard |
| Browser-Assets | werden über Workers Static Assets ausgeliefert, kein zusätzlicher Service |
| Benachrichtigungen | Telegram und Webhooks sind kostenlos; E-Mail über Resends Free-Tier |

Praktische Obergrenze im Free-Tier: eine persönliche Seite oder ein kleiner Shop mit einigen Dutzend bis wenigen
hundert Fragen pro Tag. Darüber hinaus kostet Workers Paid $5/Monat, und der Code ändert sich nicht.

---

## Fehlerbehebung

| Symptom | Ursache / Fix |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | In `wrangler.jsonc` steht noch der Null-Platzhalter. `npm run setup` ausführen, die Datei committen, neu deployen (siehe Abschnitt zum Git-Build oben). |
| Konsole meldet *Could not load sites* / `no such table` | Schema nicht angewendet: `npm run db:remote`. |
| Login schlägt immer fehl | `ADMIN_PASSWORD` ist nicht gesetzt. `wrangler secret put ADMIN_PASSWORD`, oder im Dashboard für Git-Builds eintragen. |
| Badge `No AI binding`, Antworten 500 | Das `ai`-Binding fehlt oder das Konto hat kein Workers AI. `"ai": { "binding": "AI" }` ergänzen oder auf ein OpenAI-kompatibles Modell wechseln. |
| Widget antwortet `origin not allowed` | **Allowed origin** mit den exakten Site-Origins füllen, kommagetrennt, ohne Slash am Ende. |
| `429 Daily limit reached` | `limits.perIpPerDay` erreicht (oder die Verbindung hängt hinter einer geteilten IP). In **Assistant → Guard rails** erhöhen. |
| Antworten ignorieren neue Seiten | Indexierung läuft pro Site: die Doc-Anzahl in **Knowledge** prüfen, dann eine Frage stellen, die Wortmaterial mit der Seite teilt. |

---

## Lokale Entwicklung

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 end-to-end checks against the running Worker
```

`SITEMASCOT_MOCK=1` tauscht das Modell gegen ein lokales Echo, das den abgerufenen Kontext zitiert – Konsole und Widget
sind damit ohne API-Key und ohne Netzwerk entwickelbar. `npm run build` ist nur vor `deploy` nötig: Vite schreibt die
Konsole nach `public/app`, das Wrangler als statische Assets hochlädt.

Projektstruktur:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        setup, migrate, smoke
```

---

## Roadmap

- [ ] Streaming-Antworten (SSE) und ein Tipp-Indikator, der echten Tokens folgt
- [ ] `sitemap.xml`-Import und ein „Re-Crawl“-Button, der geänderte Seiten diffed
- [ ] Feedback-Buttons (👍/👎), in D1 gespeichert und in eine „schlechteste Antworten“-Ansicht gespeist
- [ ] Konsolen-i18n (zh-CN zuerst)
- [ ] Slack-/Feishu-Payload-Presets auf dem generischen Webhook
- [ ] Mehr Widget-Presets plus ein dokumentiertes Theme-JSON, damit Looks geteilt werden können

PRs willkommen – vor allem Tokenizer-Verbesserungen, Provider-Adapter und Übersetzungen.

---

## Mitwirken

[CONTRIBUTING.md](CONTRIBUTING.md) und [SECURITY.md](SECURITY.md) lesen. Konsolen-Übersetzungen werden als
`README.<lang>.md` gepflegt: die englische Datei kopieren, die Prosa übersetzen, Codeblöcke unangetastet lassen.

## Lizenz

MIT. Nutzen, forken, an eigene Kunden verkaufen – nur den Copyright-Hinweis behalten.