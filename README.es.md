<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - una mascota conserje para tu sitio web" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="estrellas" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
  <img alt="licencia" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="entorno de ejecución" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="dependencias del runtime" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="documentación" src="https://img.shields.io/badge/docs-deploy%20guides-111?style=flat-square" />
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
  <b>Lee esto en otro idioma:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**Tus visitantes no leen el manual. Le hablan a la mascota.** Site-Mascot pone una conserje con forma de mascota en la
esquina de tu sitio -medio oculta hasta que pasas el cursor sobre ella- y responde *solo* a partir de las páginas que le
señalaste.

Un Cloudflare Worker. Una base de datos D1. Todas las mascotas, sitios y proveedores de IA que puedas llevar.
Sin almacén vectorial, sin colas, sin factura mensual.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (mascots, pages, FAQ, providers)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

<p align="center">
  <a href="https://luvchippy.github.io/Site-Mascot/docs/"><img alt="Lee la documentación de despliegue" src="https://img.shields.io/badge/📘_Deployment_docs-CLI_%2B_dashboard-4f46e5?style=for-the-badge" height="30" /></a>
</p>

---

## Por qué existe esto

Todo producto de "soporte con IA" quiere cobrarte entre $19 y $99 al mes por tener tu base de conocimiento en sus
servidores, detrás de su widget, con sus decisiones de diseño. Si mantienes un sitio personal, una página de estudio o
una tienda pequeña con personalidad, quieres tres cosas: respuestas desde *tus* páginas, una mascota que se parezca a
*la tuya* y ninguna factura mientras el tráfico es bajo.

| | Site-Mascot | Chatbots alojados |
|---|---|---|
| Costo mensual | **$0 en los planes gratuitos** | $19 - $99 |
| Dónde vive tu conocimiento | **tu base de datos D1** | su nube |
| Personalidad de la mascota | **por sitio, totalmente editable** | normalmente una sola voz |
| Proveedor de IA | **intercambiable o compartido, cualquier endpoint** | el que ellos eligen |
| Avisos de derivación | **Telegram / webhook / email, tuyos** | su lista de integraciones |
| ¿Puedes leer cada línea? | **sí, MIT** | no |

---

## Capturas de pantalla

| Mascotas - tarjetas apiladas | Proveedores de IA |
|---|---|
| ![mascotas](docs/console-mascots.png) | ![proveedores](docs/console-providers.png) |

| Modo oscuro | La mascota en su sitio |
|---|---|
| ![oscuro](docs/console-mascots-dark.png) | ![widget](docs/widget-open.png) |

---

## Lo que obtienes

- **Muchas mascotas, muchos sitios.** Cada una tiene su propio nombre, avatar, color de acento, voz, origen permitido y
  una línea de código de inserción. La consola es una pila de tarjetas: mascota → sitio → cerebro → fragmento.
- **Los proveedores son una lista, no un campo.** Mantén Workers AI junto a cualquier endpoint compatible con OpenAI
  (Zhipu, DeepSeek, Groq, OpenRouter, Ollama) en paralelo, y apunta cada mascota al que ella deba usar. Una clave,
  muchas mascotas.
- **Conocimiento que tiene permitido usar.** Rastrea una URL (un nivel de enlaces del mismo sitio), pega texto o escribe
  pares de preguntas frecuentes. Todo se divide en fragmentos dentro de D1 y se ordena con BM25: sin embeddings, sin base
  de datos vectorial, sin costo por consulta.
- **Tokenizador mixto chino/inglés.** Las secuencias CJK se indexan como unigramas + bigramas, las palabras latinas
  enteras con un stemming ligero, así una pregunta que dice "return" se encuentra con una página que dice "Returns".
- **El lanzador medio oculto.** Ella espera medio fuera de pantalla y se desliza al pasar el cursor. Lado, tamaño,
  desplazamiento, acento, avatar, animación, ancho del panel, radio de las esquinas, sonido, insignia de no leídos: todo
  es configuración, sin recompilar.
- **Tema automático que lee la página, no el sistema operativo.** En `auto` el widget muestrea el brillo del fondo de tu
  página, así un panel oscuro nunca aterriza en un sitio blanco (ni al revés).
- **Una consola de verdad** en `/app`, clara y oscura, protegida con contraseña mediante un secreto del Worker.
- **Derivación que se siente.** Reembolsos, preguntas legales, "quiero hablar con una persona": ella se salta el modelo,
  muestra tu contacto y avisa por Telegram, por un webhook o a tu bandeja de entrada -con deduplicación por conversación.
- **Plugins.** `POST /v1/chat` con una clave bearer, además de `siteMascot.open/ask/close` y eventos `sitemascot:*`.

---

## Inicio rápido

Tú creas cada recurso: este repositorio nunca toca tu cuenta de Cloudflare. Es de esperar que el primer despliegue
falle (o que despliegue sin base de datos); lee el error: ese es el camino previsto.

**Recorridos completos, con salidas y capturas: [sitio de la documentación](https://luvchippy.github.io/Site-Mascot/docs/)**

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

Luego abre `https://site-mascot.<your-subdomain>.workers.dev/app`, inicia sesión, añade un **proveedor de IA**, crea una
**mascota**, indexa su **conocimiento** y copia el fragmento de inserción.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- Ruta por CLI: [`docs/cloudflare-cli.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- Ruta por dashboard (sin terminal): [`docs/cloudflare-dashboard.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### Variables y secretos

| Nombre | Tipo | Propósito |
|---|---|---|
| `ADMIN_USER` | variable simple | nombre de inicio de sesión, por defecto `admin` |
| `ADMIN_PASSWORD` | **secreto** | la única credencial; se define con `wrangler secret put` o desde el dashboard |
| `SESSION_SECRET` | secreto, opcional | mantiene las sesiones válidas cuando rotas la contraseña |

### Proveedores de modelos

| Tipo | Qué poner en la consola | Notas |
|---|---|---|
| **Workers AI** | un id de modelo `@cf/…`, p. ej. `@cf/qwen/qwen2.5-7b-instruct` | requiere descomentar el binding `ai`; cupo diario gratuito, sin clave |
| **Compatible con OpenAI** | URL base + clave + modelo | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` es gratis), DeepSeek, Groq, OpenRouter, Ollama local |

---

## Cómo se responde una pregunta

1. El widget hace POST de los últimos 12 turnos a `/v1/chat` con la clave pública del sitio.
2. El Worker compara el `Origin` con la lista de permitidos de la mascota y luego cuenta al visitante contra el tope
   diario en D1.
3. Recuperación: los tokens de la consulta se emparejan con `LIKE` de SQL sobre `lower(body)` (filtro grueso y barato) y
   después se reordenan con BM25 en JS. Los 6 mejores fragmentos se empaquetan en un presupuesto de contexto de 6 kB.
4. El prompt se arma con: reglas internas → tus instrucciones de propietario → contacto humano → pares de preguntas
   frecuentes → texto de origen.
5. Responde el modelo asignado a esa mascota. Si la recuperación no encontró nada, la respuesta se fuerza a tu línea de
   fallback y el widget muestra la tarjeta de derivación.
6. Ambos mensajes se guardan en D1 (`messages`); la respuesta lleva `sources[]` y una bandera `handoff`.
7. En la derivación (o ante un error del proveedor) las notificaciones se abren en abanico: Telegram, webhook, correo;
   cada una opcional, cada una con enfriamiento por conversación.

Las reglas de fundamentación no son sugerencias dentro de un prompt: son la estructura. Un contexto vacío significa "no
lo sé", nunca una suposición.

---

## Configuración

Todo vive en una sola columna JSON por mascota, editada en la consola. Los valores por defecto están en [`src/env.ts`](src/env.ts).

| Grupo | Claves |
|---|---|
| `brand` | `name`, `avatar` (emoji o URL de imagen), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (instrucciones del propietario), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | fallback en línea: `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` (se usa cuando no hay un proveedor compartido asignado) |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Sobrescrituras por página

Un mismo Worker puede servir varios aspectos. Todo lo que definas en `window.siteMascot` antes del script gana sobre la
configuración guardada:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Notificaciones

Abre **Assistant → Ping me**. Nada es obligatorio: elige los canales que realmente usas.

| Canal | Qué necesitas | Notas |
|---|---|---|
| **Telegram** | token de bot de [@BotFather](https://t.me/BotFather) + tu chat id | gratis, instantáneo, funciona en el teléfono |
| **Webhook** | cualquier URL | `POST` en JSON; envía tanto `text` (Slack) como `content` (Discord) |
| **Correo electrónico** | clave de API de [Resend](https://resend.com) + un `from` verificado | los Workers no pueden enviar correo directamente; el plan gratuito son 3k/mes |

Dos disparadores, ambos opcionales: **al derivar** y **ante errores del modelo**. `windowMinutes` (10 por defecto) evita
que un visitante conversador se convierta en un buscapersonas.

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

- Sin clave bearer, envía `{"key":"pk_…","messages":[…]}` desde un navegador; aplica la lista de permitidos de `Origin`.
- Las claves de API se crean en **API & plugins**, se guardan como hashes SHA-256 y tienen límite de tasa por visitante y día.
- Los errores son JSON: `{"error":"…"}` con 400 / 401 / 403 / 429 / 503.

### `GET /v1/site/:key` - configuración pública (sin credenciales)
### `GET /v1/health` - `{"ok":true,"name":"Site-Mascot","version":"0.2.0","database":true,"ai":true}`

### Runtime del widget

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');
SiteMascot.reset();
SiteMascot.config();
```

Eventos en `window`: `sitemascot:open`, `sitemascot:close`, `sitemascot:message`, `sitemascot:reply`,
`sitemascot:error`.

---

## Modelo de seguridad

- **Una sola credencial.** `ADMIN_PASSWORD` (+ `ADMIN_USER` opcional) es un secreto del Worker. Las sesiones son cookies
  HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`, 7 días), firmadas con `SESSION_SECRET` cuando existe.
- **Freno contra fuerza bruta.** 8 inicios de sesión fallidos por IP por minuto, dentro del isolate.
- **Lista de orígenes permitidos** por mascota. Vacía significa "cualquier origen": bien mientras pruebas, ciérrala antes
  de lanzar.
- **Límites de tasa.** `perIpPerDay` preguntas por visitante en D1; `maxInputChars` acota el relleno de prompts.
- **Almacenamiento de claves.** Las claves del widget son públicas por diseño (`pk_…`). Las claves de plugins se guardan
  con hash. Las claves de API de los modelos y los secretos de notificación viven en tu fila de D1, se eliminan de toda
  respuesta pública y nunca llegan a un navegador.
- **Superficie del prompt.** El texto del visitante se trunca y se pasa solo como turnos de usuario; el prompt del sistema
  se construye en el servidor.

Lo que el Worker envía fuera: la pregunta, los fragmentos recuperados y tus instrucciones al proveedor de modelos que
configuraste; el texto de derivación, a los canales que configuraste. Nada más. Sin analíticas, sin telemetría.

---

## Costo

| Pieza | Realidad del plan gratuito |
|---|---|
| Workers | 100k solicitudes/día |
| D1 | almacenamiento del plan gratuito + lecturas de filas diarias |
| Workers AI | 10,000 neuronas/día (unas cuantas respuestas cortas) |
| Assets estáticos | los sirven los assets estáticos de Workers |
| Notificaciones | Telegram y los webhooks gratis; correo con el plan gratuito de Resend |

Techo práctico: un sitio personal o una tienda pequeña con decenas o bajos cientos de preguntas al día. Más allá de eso,
Workers Paid son $5/mes y el código no cambia.

---

## Solución de problemas

| Síntoma | Causa / solución |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | Desplegaste antes de conectar el binding. Crea la D1, pega el id, descomenta `d1_databases` y vuelve a desplegar. |
| La consola muestra `this Worker has no database yet` | La misma causa, pero detectada en tiempo de ejecución en lugar del build; el aviso enlaza a la documentación. |
| `no such table: sites` | Esquema no aplicado: `npm run db:remote`. |
| El inicio de sesión siempre falla | `ADMIN_PASSWORD` sin definir. Secreto (CLI) o Variables and Secrets (dashboard). |
| Píldora `No AI binding` | El binding `ai` está comentado: descomméntalo o usa un proveedor compatible con OpenAI. |
| Las respuestas ignoran una página | No está indexada: pestaña Knowledge → revisa el conteo de documentos, haz una pregunta que comparta palabras. |
| `origin not allowed` | Rellena *Allowed origin* con el origen o los orígenes exactos, separados por comas, sin barra final. |
| `429 Daily limit reached` | Se alcanzó `limits.perIpPerDay`: súbelo en Assistant → Guard rails. |

---

## Desarrollo local

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 end-to-end checks against the running Worker
```

`npm run dev` usa `wrangler.dev.jsonc` (id de base de datos ficticio, modelo simulado) para que puedas ir haciendo clic
sin cuenta de Cloudflare. Los despliegues siempre leen `wrangler.jsonc`.

Estructura del proyecto:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
docs/           GitHub Pages: landing + deployment guides
migrations/     D1 schema (0001 init, 0002 notify, 0003 providers)
scripts/        migrate, smoke
```

---

## Hoja de ruta

- [ ] Respuestas en streaming (SSE) y un indicador de escritura que siga los tokens reales
- [ ] Importación de `sitemap.xml` y un botón de "reindexar" que compara las páginas modificadas
- [ ] Botones de feedback (👍/👎) guardados en D1, que alimentan una vista de "peores respuestas"
- [ ] i18n de la consola (zh-CN primero)
- [ ] Presets de mascota (avatares, paletas, voces) que la gente pueda compartir como JSON
- [ ] Presets de payload para Slack / Feishu sobre el webhook genérico

Se aceptan PR, sobre todo mejoras del tokenizador, adaptadores de proveedores y traducciones.

---

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y [SECURITY.md](SECURITY.md). Las traducciones de este README viven junto a él como
`README.<lang>.md`; copia el inglés, traduce la prosa y deja los bloques de código sin tocar.

## Licencia

MIT. Úsalo, haz fork, véndelo a tus clientes; solo mantén el aviso de copyright.