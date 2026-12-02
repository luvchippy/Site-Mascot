<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - un asistente de IA para tu sitio web" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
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

**Los visitantes no leen tu FAQ. Preguntan.** Site-Mascot es un pequeño asistente de IA que vive medio oculto en el borde de tu
sitio, responde *solo* a partir de las páginas que le indicaste y te avisa cuando un visitante necesita a una persona.

Un Cloudflare Worker. Una base de datos D1. Sin almacén vectorial, sin colas, sin cron, sin factura mensual.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## Por qué existe esto

Todo producto de "soporte con IA" quiere cobrarte entre $19 y $99 al mes por tener tu base de conocimiento en sus
servidores, detrás de su widget, con sus decisiones de diseño. Si tienes un sitio personal, una página de estudio o una
tienda pequeña, necesitas tres cosas: que responda desde *tus* páginas, que se vea como *tu* sitio y que no cueste nada
mientras el tráfico es bajo.

Site-Mascot es eso, en ~4k líneas que puedes leer en una tarde.

| | Site-Mascot | Chatbots alojados |
|---|---|---|
| Costo mensual | **$0 en los planes gratuitos** | $19 – $99 |
| Dónde vive tu conocimiento | **tu base de datos D1** | su nube |
| Aspecto del widget | configuración + sobrescrituras por página | normalmente fijo |
| Avisos de derivación | **Telegram / webhook / email, tuyos** | su lista de integraciones |
| Superficie de plugins | **API HTTP abierta + eventos de window** | SDK del proveedor |
| ¿Puedes leer cada línea? | **sí, MIT** | no |

---

## Capturas de pantalla

| Consola - asistente y vista previa en vivo | Widget, abierto |
|---|---|
| ![console](docs/console-assistant.png) | ![widget](docs/widget-open.png) |

| Conocimiento | Aspecto y estilo |
|---|---|
| ![knowledge](docs/console-knowledge.png) | ![look](docs/console-look.png) |

---

## Qué obtienes

- **Conocimiento desde tus propias páginas.** Rastrea una URL (un nivel de enlaces del mismo sitio), pega texto o escribe
  pares de preguntas frecuentes. Todo se divide en fragmentos dentro de D1 y se ordena con BM25: sin embeddings, sin base
  de datos vectorial, sin costo por consulta.
- **Tokenizador mixto chino/inglés.** Las secuencias CJK se indexan como unigramas + bigramas, y las palabras latinas
  enteras. Las preguntas en chino recuperan páginas en chino sin cargar ninguna librería de segmentación.
- **Un lanzador medio oculto.** La burbuja espera medio fuera de pantalla y se desliza al pasar el cursor. Lado, tamaño,
  desplazamiento, color de acento, avatar, animación, ancho del panel, radio de las esquinas, sonido, insignia de no
  leídos, chips de "respondido desde": todo es configuración, sin recompilar.
- **Tema automático que lee la página, no el sistema operativo.** En `auto`, el widget muestrea el brillo del fondo de tu
  página, así un panel oscuro nunca aterriza en un sitio blanco (ni al revés).
- **Una consola de verdad** en `/app` - protegida con contraseña mediante un secreto del Worker, cookie firmada con HMAC y
  limitación de fuerza bruta. Prompt, tono, idioma, correo de derivación, claves de modelo, límites de tasa, vista previa
  en vivo en iframe, fragmento para insertar.
- **Derivación que se nota.** Las preguntas de reembolso, legales o de "hablar con una persona" saltan el modelo y muestran
  tu contacto, y opcionalmente avisan a tu teléfono por Telegram, un webhook o correo, para que ningún cliente potencial
  muera en una pestaña.
- **Plugins.** `POST /v1/chat` con una clave bearer, además de `SiteMascot.open/ask/close` y eventos `Site-Mascot:*` en `window`.

---

## Inicio rápido

Necesitas Node 20+, una cuenta de Cloudflare y unos cinco minutos.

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

Luego:

1. Abre `https://site-mascot.<your-subdomain>.workers.dev/app` e inicia sesión (`admin` + la contraseña que acabas de definir).
2. **Websites → New website** - ponle nombre y coloca tu dominio en *Allowed origin*.
3. **Knowledge** - pega tus preguntas frecuentes, o suelta `https://yoursite.com/faq` y deja que rastree 10 páginas.
4. **Embed** - copia el fragmento de una línea en tu sitio, antes de `</body>`.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### Desplegar con el build de Git de Cloudflare en lugar de la CLI

Workers Builds clona tu repositorio, así que **`database_id` debe ir en el commit**, no pasarse en el momento del despliegue:

1. Ejecuta `npm run setup` una vez en local - reescribe `wrangler.jsonc` con el id real. Haz commit de ese archivo.
2. En el dashboard: **Workers → your worker → Settings → Variables and Secrets** añade `ADMIN_PASSWORD` (cifrado) y
   `ADMIN_USER` si quieres otro nombre. Los secretos de `wrangler secret put` no existen en un entorno de build nuevo.
3. Haz push. Si el build todavía dice `D1 binding 'DB' references database … which was not found [code: 10181]`, el
   marcador de posición `00000000-…` sigue en `wrangler.jsonc`.

### Dominio propio (opcional, recomendado)

Workers → tu worker → **Settings → Domains & Routes → Add custom domain**, por ejemplo `clerk.yoursite.com`, e inserta el
widget desde ahí.

### Elección de modelo

| Proveedor | Qué poner en la consola | Notas |
|---|---|---|
| **Workers AI** (por defecto) | id del modelo, p. ej. `@cf/qwen/qwen2.5-7b-instruct` | Usa el binding `AI` que ya está en `wrangler.jsonc`; cupo gratuito de neuronas por día |
| **Compatible con OpenAI** | URL base + clave + modelo | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` es gratis), DeepSeek, Groq, OpenRouter, Ollama local |

¿No quieres el binding `AI`? Bórralo de `wrangler.jsonc` y usa en su lugar un endpoint compatible con OpenAI.

---

## Cómo se responde una pregunta

1. El widget hace POST de los últimos 12 turnos a `/v1/chat` con la clave pública del sitio.
2. El Worker compara el `Origin` con la lista de permitidos del sitio y luego cuenta al visitante contra el tope diario en D1.
3. Recuperación: los tokens de la consulta se emparejan con `LIKE` de SQL (filtro grueso y barato) y después se reordenan
   con BM25 en JS. Los 6 mejores fragmentos se empaquetan en un presupuesto de contexto de 6 kB.
4. El prompt se arma con: reglas internas → tus instrucciones de propietario → contacto humano → pares de preguntas
   frecuentes → texto de origen.
5. El modelo responde. Si la recuperación no devolvió nada, la respuesta se fuerza a tu línea de fallback y el widget muestra
   la tarjeta de derivación.
6. Ambos mensajes se guardan en D1 (`messages`) y la respuesta vuelve con `sources[]` y una bandera `handoff`.
7. Si `handoff` es true (o la llamada al modelo falló), se dispara un abanico de notificaciones: Telegram, webhook, correo,
   cada uno opcional y cada uno deduplicado por conversación.

Las reglas de fundamentación no son sugerencias dentro de un prompt: son la estructura. Un contexto vacío significa "no lo
sé", nunca una suposición.

---

## Configuración

Todo vive en una sola columna JSON por sitio, editada en la consola. Los valores por defecto están en [`src/env.ts`](src/env.ts).

| Grupo | Claves |
|---|---|
| `brand` | `name`, `avatar` (emoji o URL de imagen), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (instrucciones del propietario), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Sobrescrituras por página

Un solo Worker puede servir varios aspectos. Lo que definas en `window.siteMascot` antes del script gana sobre la configuración
guardada:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Notificaciones

Abre **Assistant → Ping me**. Nada es obligatorio: elige los canales que realmente usas.

| Canal | Qué necesitas | Notas |
|---|---|---|
| **Telegram** | token de bot de [@BotFather](https://t.me/BotFather) + tu chat id | Gratis, instantáneo, funciona en el teléfono; la opción más fiable para quien trabaja solo |
| **Webhook** | cualquier URL | `POST` en JSON. Envía tanto `text` (compatible con Slack) como `content` (compatible con Discord), además de `question`, `answer`, `session`, `origin`, `reason` |
| **Email** | clave de API de [Resend](https://resend.com) + una dirección `from` verificada | Los Workers no pueden enviar correo directamente; el plan gratuito de Resend son 3k/mes |

Dos disparadores, ambos opcionales: **al derivar** (el visitante pidió una persona o nada coincidió) y **ante errores del
modelo**. `windowMinutes` (10 por defecto) evita que un visitante conversador se convierta en un buscapersonas: un aviso por
conversación por ventana.

Ejemplo de payload:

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

- Sin clave bearer, envía `{"key":"pk_…","messages":[…]}` desde el navegador; aplica la lista de permitidos de `Origin`.
- Las claves de API se crean en **API & plugins**, se guardan como hashes SHA-256 y tienen límite de tasa por visitante al día.
- Los errores son JSON: `{"error":"…"}` con 400 / 401 / 403 / 429 / 502.

### `GET /v1/site/:key` - configuración pública (sin credenciales)
### `GET /v1/health` - `{"ok":true,"name": "site-mascot","version":"0.1.0"}`

### Runtime del widget

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');   // opens + sends
SiteMascot.reset();                       // clears the transcript
SiteMascot.config();                      // the resolved config
```

Eventos en `window`: `Site-Mascot:open`, `Site-Mascot:close`, `Site-Mascot:message`, `Site-Mascot:reply`, `Site-Mascot:error`.

---

## Modelo de seguridad

- **Una sola credencial.** `ADMIN_PASSWORD` (más el opcional `ADMIN_USER`, por defecto `admin`) se define con
  `wrangler secret put` o en el dashboard. Las sesiones son cookies HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`, 7 días),
  firmadas con `SESSION_SECRET` si existe.
- **Freno contra fuerza bruta.** 8 inicios de sesión fallidos por IP por minuto, dentro del isolate.
- **Lista de orígenes permitidos** por sitio. Vacía significa "cualquier origen": bien mientras pruebas, ciérrala antes de
  lanzar.
- **Límites de tasa.** `perIpPerDay` preguntas por visitante, contadas en D1; `maxInputChars` acota el relleno de prompts.
- **Almacenamiento de claves.** Las claves del widget son públicas por diseño (`pk_…`). Las claves de plugins se guardan con
  hash. Las claves de API de los modelos y los secretos de notificación viven en tu propia fila de D1, se eliminan de toda
  respuesta pública y nunca llegan a un navegador.
- **Superficie del prompt.** El texto del visitante se trunca y se pasa solo como turnos de usuario; el prompt del sistema se
  construye en el servidor y nunca se devuelve al navegador.

Lo que el Worker envía fuera de la máquina: la pregunta, los fragmentos recuperados y tus instrucciones van al proveedor de
modelo que configuraste; el texto de derivación va a los canales que configuraste. Nada más. Sin analíticas, sin telemetría.

---

## Costo

| Pieza | Realidad del plan gratuito |
|---|---|
| Workers | 100k solicitudes/día |
| D1 | almacenamiento del plan gratuito + lecturas de filas diarias; unos miles de fragmentos y unos cientos de preguntas y respuestas al día caben cómodamente |
| Workers AI | 10,000 neuronas/día - unos cientos de respuestas cortas; consulta el dashboard para la tasa de tu modelo |
| Assets del navegador | los sirven los assets estáticos de Workers, sin servicio extra |
| Notificaciones | Telegram y los webhooks son gratis; correo con el plan gratuito de Resend |

Techo práctico en el plan gratuito: un sitio personal o una tienda pequeña con decenas o bajos cientos de preguntas al día.
Más allá de eso, Workers Paid son $5/mes y el código no cambia.

---

## Solución de problemas

| Síntoma | Causa / solución |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | `wrangler.jsonc` todavía tiene el marcador de posición todo ceros. Ejecuta `npm run setup`, haz commit del archivo y vuelve a desplegar (mira la sección del build por Git más arriba). |
| La consola dice *Could not load sites* / `no such table` | Esquema no aplicado: `npm run db:remote`. |
| El inicio de sesión siempre falla | `ADMIN_PASSWORD` no está definido. `wrangler secret put ADMIN_PASSWORD`, o añádelo en el dashboard para builds por Git. |
| Píldora `No AI binding`, respuestas 500 | Falta el binding `ai` o la cuenta no tiene Workers AI. Añade `"ai": { "binding": "AI" }` o cambia a un modelo compatible con OpenAI. |
| El widget responde `origin not allowed` | Rellena **Allowed origin** con el origen u orígenes exactos del sitio, separados por comas, sin barra final. |
| `429 Daily limit reached` | Se alcanzó `limits.perIpPerDay` (o estás detrás de una IP compartida). Súbelo en **Assistant → Guard rails**. |
| Las respuestas ignoran páginas nuevas | La indexación es por sitio: revisa el conteo de documentos en **Knowledge** y luego haz una pregunta que comparta palabras con la página. |

---

## Desarrollo local

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 end-to-end checks against the running Worker
```

`SITEMASCOT_MOCK=1` cambia el modelo por un eco local que cita el contexto recuperado, para que puedas desarrollar la consola y
el widget sin clave de API y sin red. `npm run build` solo hace falta antes de `deploy` - Vite emite la consola en
`public/app`, que Wrangler sube como assets estáticos.

Estructura del proyecto:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        setup, migrate, smoke
```

---

## Hoja de ruta

- [ ] Respuestas en streaming (SSE) y un indicador de escritura que siga los tokens reales
- [ ] Importación de `sitemap.xml` y un botón de "reindexar" que compara las páginas modificadas
- [ ] Botones de feedback (👍/👎) guardados en D1, que alimentan una vista de "peores respuestas"
- [ ] i18n de la consola (zh-CN primero)
- [ ] Presets de payload para Slack / Feishu sobre el webhook genérico
- [ ] Más presets de widget, y un JSON de tema documentado para que la gente comparta aspectos

Los PR son bienvenidos, sobre todo mejoras del tokenizador, adaptadores de proveedores y traducciones.

---

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y [SECURITY.md](SECURITY.md). Las traducciones de la consola se gestionan como
archivos `README.<lang>.md`: copia el inglés, traduce la prosa y deja los bloques de código sin tocar.

## Licencia

MIT. Úsalo, haz fork, véndelo a tus clientes; solo mantén el aviso de copyright.