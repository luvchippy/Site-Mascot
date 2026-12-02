<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - um concierge em forma de mascote para o seu site" width="100%" />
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

**Os seus visitantes não leem o manual. Eles conversam com a mascote.** O Site-Mascot coloca um concierge em forma de
mascote no canto do seu site - meio escondida até você passar o mouse por cima dela - e ela responde *apenas* a partir das
páginas que você indicou.

Um Cloudflare Worker. Um banco D1. Quantas mascotes, sites e provedores de IA você conseguir acompanhar.
Sem vector store, sem fila, sem conta mensal.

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

## Por que isto existe

Todo produto de "suporte com IA" quer $19-99/mês para manter a sua base de conhecimento nos servidores deles, atrás do
widget deles, com as decisões de design deles. Se você mantém um site pessoal, uma página de estúdio ou uma loja pequena
com personalidade, você quer três coisas: respostas a partir das *suas* páginas, uma mascote que se pareça com a *sua* e
nenhuma fatura enquanto o tráfego é baixo.

| | Site-Mascot | Chatbots hospedados |
|---|---|---|
| Custo mensal | **$0 nos planos gratuitos** | $19 - $99 |
| Onde vive o seu conhecimento | **no seu banco D1** | na nuvem deles |
| Personalidade da mascote | **por site, totalmente editável** | geralmente uma só voz |
| Provedor de IA | **troque ou compartilhe, qualquer endpoint** | a escolha deles |
| Avisos de hand-off | **Telegram / webhook / e-mail, seus** | a lista de integrações deles |
| Dá para ler cada linha? | **sim, MIT** | não |

---

## Capturas de tela

| Mascotes - cartões empilhados | Provedores de IA |
|---|---|
| ![mascotes](docs/console-mascots.png) | ![provedores](docs/console-providers.png) |

| Modo escuro | A mascote em ação |
|---|---|
| ![escuro](docs/console-mascots-dark.png) | ![widget](docs/widget-open.png) |

---

## O que você recebe

- **Muitas mascotes, muitos sites.** Cada uma tem o próprio nome, avatar, cor de destaque, voz, origem permitida e uma
  linha de código de incorporação. O console é uma pilha de cartões: mascote → site → cérebro → trecho.
- **Provedores são uma lista, não um campo.** Mantenha Workers AI e qualquer endpoint compatível com OpenAI (Zhipu,
  DeepSeek, Groq, OpenRouter, Ollama) lado a lado, e aponte cada mascote para o que ela deve usar. Uma chave, muitas
  mascotes.
- **Conhecimento que ela pode usar.** Rastreie uma URL (um nível de links do mesmo site), cole texto ou escreva pares de
  FAQ. Tudo é fatiado no D1 e ranqueado com BM25 - sem embeddings, sem banco vetorial, sem custo por consulta.
- **Tokenizador misto de chinês/inglês.** Sequências CJK são indexadas como unigramas + bigramas, e as palavras latinas
  inteiras com stemming leve, então uma pergunta que diz "return" encontra uma página que diz "Returns".
- **O lançador meio escondido.** Ela espera meio fora da tela e desliza para fora no hover. Lado, tamanho, deslocamento,
  cor de destaque, avatar, animação, largura do painel, raio dos cantos, som, selo de não lidas: tudo é configuração, sem
  rebuild.
- **Tema automático que lê a página, não o SO.** Em `auto` o widget mede o brilho do fundo da sua página, então um painel
  escuro nunca cai num site branco (nem o contrário).
- **Um console de verdade** em `/app`, claro e escuro, protegido por senha com um segredo do Worker.
- **Um hand-off que você sente.** Reembolsos, questões jurídicas, "quero falar com uma pessoa": ela pula o modelo, mostra
  o seu contato e dá um ping no Telegram, num webhook ou no seu e-mail - com deduplicação por conversa.
- **Plugins.** `POST /v1/chat` com uma chave bearer, mais `siteMascot.open/ask/close` e eventos `sitemascot:*`.

---

## Início rápido

Você cria todos os recursos por conta própria - este repositório nunca toca na sua conta Cloudflare. Espere que o
primeiro deploy falhe (ou que faça o deploy sem banco) e leia o erro: é esse o caminho previsto.

**Passo a passo completo, com saídas e capturas de tela: [site da documentação](https://luvchippy.github.io/Site-Mascot/docs/)**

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

Depois abra `https://site-mascot.<your-subdomain>.workers.dev/app`, entre, adicione um **provedor de IA**, crie uma
**mascote**, indexe o **conhecimento** dela e copie o trecho de incorporação.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- Caminho pela CLI: [`docs/cloudflare-cli.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- Caminho pelo painel (sem terminal): [`docs/cloudflare-dashboard.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### Variáveis e segredos

| Nome | Tipo | Finalidade |
|---|---|---|
| `ADMIN_USER` | variável simples | nome de login, padrão `admin` |
| `ADMIN_PASSWORD` | **segredo** | a única credencial; definida com `wrangler secret put` ou pelo painel |
| `SESSION_SECRET` | segredo, opcional | mantém as sessões válidas durante uma troca de senha |

### Provedores de modelo

| Tipo | O que colocar no console | Observações |
|---|---|---|
| **Workers AI** | um id de modelo `@cf/…`, ex. `@cf/qwen/qwen2.5-7b-instruct` | exige o binding `ai` descomentado; cota diária gratuita, sem chave |
| **Compatível com OpenAI** | URL base + chave + modelo | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` é gratuito), DeepSeek, Groq, OpenRouter, Ollama local |

---

## Como uma pergunta é respondida

1. O widget faz POST dos últimos 12 turnos para `/v1/chat` com a chave pública do site.
2. O Worker confere o `Origin` contra a allow-list da mascote e então conta o visitante contra o teto diário no D1.
3. Recuperação: os tokens da consulta são casados com `LIKE` de SQL sobre `lower(body)` (filtro grosso e barato) e depois
   reordenados com BM25 em JS. Os 6 melhores chunks entram num orçamento de contexto de 6 kB.
4. O prompt é montado a partir de: regras internas → suas instruções de dono → contato humano → pares de FAQ → texto da
   fonte.
5. O modelo atribuído àquela mascote responde. Se a recuperação não encontrou nada, a resposta é forçada para a sua frase
   de fallback e o widget mostra o cartão de hand-off.
6. As duas mensagens caem no D1 (`messages`), e a resposta volta com `sources[]` e uma flag `handoff`.
7. No hand-off (ou em erro do provedor) as notificações saem em leque: Telegram, webhook, e-mail - cada um opcional, cada
   um com cooldown por conversa.

As regras de ancoragem não são sugestões dentro de um prompt - são a estrutura: contexto vazio significa "não sei", nunca
um chute.

---

## Configuração

Tudo vive numa única coluna JSON por mascote, editada no console. Os padrões estão em [`src/env.ts`](src/env.ts).

| Grupo | Chaves |
|---|---|
| `brand` | `name`, `avatar` (emoji ou URL de imagem), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (instruções do dono), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | fallback inline: `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` (usado quando nenhum provedor compartilhado está atribuído) |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Substituições por página

Um Worker pode servir várias aparências. O que você definir em `window.siteMascot` antes do script vence a configuração
salva:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Notificações

Abra **Assistant → Ping me**. Nada é obrigatório - escolha os canais que você realmente usa.

| Canal | O que você precisa | Observações |
|---|---|---|
| **Telegram** | token do bot do [@BotFather](https://t.me/BotFather) + seu chat id | gratuito, instantâneo, funciona no celular |
| **Webhook** | qualquer URL | `POST` JSON, envia tanto `text` (Slack) quanto `content` (Discord) |
| **E-mail** | chave de API do [Resend](https://resend.com) + um `from` verificado | Workers não enviam e-mail direto; o plano gratuito é 3k/mês |

Dois gatilhos, ambos opcionais: **no hand-off** e **em erros do modelo**. `windowMinutes` (padrão 10) evita que um
visitante falante vire um pager.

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

- Sem chave bearer, envie `{"key":"pk_…","messages":[…]}` pelo navegador; a allow-list de `Origin` se aplica.
- As chaves de API são criadas em **API & plugins**, guardadas como hashes SHA-256 e limitadas por visitante por dia.
- Erros são JSON: `{"error":"…"}` com 400 / 401 / 403 / 429 / 503.

### `GET /v1/site/:key` - configuração pública (credenciais removidas)
### `GET /v1/health` - `{"ok":true,"name":"Site-Mascot","version":"0.1.0","database":true,"ai":true}`

### Runtime do widget

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');
SiteMascot.reset();
SiteMascot.config();
```

Eventos em `window`: `sitemascot:open`, `sitemascot:close`, `sitemascot:message`, `sitemascot:reply`,
`sitemascot:error`.

---

## Modelo de segurança

- **Uma credencial.** `ADMIN_PASSWORD` (+ `ADMIN_USER` opcional) é um segredo do Worker. As sessões são cookies
  HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`, 7 dias), assinados com `SESSION_SECRET` quando ele existe.
- **Freio de força bruta.** 8 logins falhos por IP por minuto, dentro do isolate.
- **Allow-list de origin** por mascote. Vazio significa "qualquer origin" - ok enquanto testa, restrinja antes de lançar.
- **Limites de taxa.** `perIpPerDay` perguntas por visitante no D1; `maxInputChars` limita o entupimento de prompt.
- **Armazenamento de chaves.** As chaves do widget são públicas por design (`pk_…`). As chaves de plugin são guardadas com
  hash. As chaves de API do modelo e os segredos de notificação ficam na sua linha do D1, são removidas de toda resposta
  pública e nunca chegam a um navegador.
- **Superfície do prompt.** O texto do visitante é truncado e passado apenas como turnos de usuário; o prompt de sistema é
  montado no servidor.

O que o Worker envia para fora: a pergunta, os chunks recuperados e as suas instruções para o provedor de modelo que você
configurou; o texto do hand-off para os canais que você configurou. Nada mais. Sem analytics, sem telemetria.

---

## Custo

| Peça | Realidade do plano gratuito |
|---|---|
| Workers | 100 mil requisições/dia |
| D1 | armazenamento do plano gratuito + leituras de linhas diárias |
| Workers AI | 10.000 neurons/dia (algumas centenas de respostas curtas) |
| Assets estáticos | servidos pelos assets estáticos do Workers |
| Notificações | Telegram e webhooks gratuitos; e-mail pelo plano gratuito do Resend |

Teto prático: um site pessoal ou uma loja pequena fazendo de dezenas a poucas centenas de perguntas por dia. Acima disso,
o Workers Paid é $5/mês e o código não muda.

---

## Solução de problemas

| Sintoma | Causa / correção |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | Você fez o deploy antes de ligar o binding. Crie o D1, cole o id, descomente `d1_databases` e refaça o deploy. |
| O console mostra "this Worker has no database yet" | A mesma causa, detectada em tempo de execução em vez de build - o aviso aponta para a documentação. |
| `no such table: sites` | Schema não aplicado: `npm run db:remote`. |
| O login sempre falha | `ADMIN_PASSWORD` não está definida. Segredo (CLI) ou Variables and Secrets (painel). |
| Selo `No AI binding` | Binding `ai` comentado - descomente, ou use um provedor compatível com OpenAI. |
| As respostas ignoram uma página | Não indexada: aba Knowledge → confira a contagem de documentos, faça uma pergunta que compartilhe palavras. |
| `origin not allowed` | Preencha *Allowed origin* com o(s) origin(s) exatos, separados por vírgula, sem barra no final. |
| `429 Daily limit reached` | `limits.perIpPerDay` atingido - aumente em Assistant → Guard rails. |

---

## Desenvolvimento local

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 end-to-end checks against the running Worker
```

`npm run dev` usa `wrangler.dev.jsonc` (id de banco fictício, modelo mockado) para você clicar à vontade sem uma conta
Cloudflare. Os deploys sempre leem `wrangler.jsonc`.

Estrutura do projeto:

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

- [ ] Respostas em streaming (SSE) e um indicador de digitação que acompanha os tokens reais
- [ ] Importação de `sitemap.xml`, mais um botão de "recrawl" que faz diff das páginas alteradas
- [ ] Botões de feedback (👍/👎) guardados no D1, alimentando uma visão de "piores respostas"
- [ ] i18n do console (zh-CN primeiro)
- [ ] Presets de mascote (avatares, paletas, vozes) que as pessoas possam compartilhar como JSON
- [ ] Presets de payload para Slack / Feishu em cima do webhook genérico

PRs são bem-vindos - especialmente melhorias no tokenizador, adaptadores de provedor e traduções.

---

## Contribuindo

Leia [CONTRIBUTING.md](CONTRIBUTING.md) e [SECURITY.md](SECURITY.md). As traduções deste README ficam ao lado dele como
`README.<lang>.md`; copie o em inglês, traduza a prosa, não mexa nos blocos de código.

## Licença

MIT. Use, faça fork, venda para os seus clientes - só mantenha o aviso de copyright.