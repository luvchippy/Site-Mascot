<div align="center">
  <img src="docs/banner.svg" alt="noclerk - um atendente de IA para o seu site" width="100%" />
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
  <b>Leia isto em outro idioma:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**Visitantes não leem o seu FAQ. Eles perguntam.** O noclerk é um pequeno atendente de IA que fica meio escondido na
borda do seu site, responde *apenas* a partir das páginas que você apontou e avisa você quando um visitante precisa de
uma pessoa.

Um Cloudflare Worker. Um banco D1. Sem vector store, sem fila, sem cron, sem conta mensal.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## Por que isto existe

Todo produto de "suporte com IA" quer $19–99/mês para manter a sua base de conhecimento nos servidores deles, atrás do
widget deles, com as decisões de design deles. Se você mantém um site pessoal, uma página de estúdio ou uma loja
pequena, você precisa de três coisas: que ele responda a partir das *suas* páginas, que ele pareça o *seu* site e que
não custe nada enquanto o tráfego é baixo.

O noclerk é isso, em ~4k linhas que você lê numa tarde.

| | noclerk | Chatbots hospedados |
|---|---|---|
| Custo mensal | **$0 nos planos gratuitos** | $19 – $99 |
| Onde vive o seu conhecimento | **seu banco D1** | a nuvem deles |
| Aparência do widget | config + substituições por página | geralmente fixa |
| Pings de hand-off | **Telegram / webhook / e-mail, seus** | a lista de integrações deles |
| Superfície de plugins | **API HTTP aberta + eventos em window** | SDK do fornecedor |
| Dá para ler cada linha? | **sim, MIT** | não |

---

## Capturas de tela

| Console - assistente & prévia ao vivo | Widget, aberto |
|---|---|
| ![console](docs/console-assistant.png) | ![widget](docs/widget-open.png) |

| Conhecimento | Aparência |
|---|---|
| ![conhecimento](docs/console-knowledge.png) | ![aparência](docs/console-look.png) |

---

## O que você recebe

- **Conhecimento das suas próprias páginas.** Rastreie uma URL (um nível de links do mesmo site), cole texto ou escreva
  pares de FAQ. Tudo é fatiado em chunks no D1 e ranqueado com BM25 - sem embeddings, sem banco vetorial, sem custo por
  consulta.
- **Tokenizador misto de chinês/inglês.** Sequências CJK são indexadas como unigramas + bigramas, palavras latinas
  inteiras. Perguntas em chinês recuperam páginas em chinês sem carregar uma biblioteca de segmentação.
- **Um lançador meio escondido.** A bolha espera meio fora da tela e desliza ao passar o mouse. Lado, tamanho,
  deslocamento, cor de destaque, avatar, animação, largura do painel, raio dos cantos, som, selo de não lidas, chips de
  "respondido de": tudo é configuração, sem rebuild.
- **Tema automático que lê a página, não o SO.** Em `auto`, o widget mede o brilho do fundo da sua página, então um
  painel escuro nunca cai num site branco (nem o contrário).
- **Um console de verdade** em `/app` - protegido por senha com um segredo do Worker, cookie assinado com HMAC,
  limitação de força bruta. Prompt, tom, idioma, e-mail de hand-off, chaves de modelo, limites de taxa, prévia ao vivo
  em iframe, trecho de incorporação.
- **Hand-off que você sente.** Perguntas de reembolso / jurídico / "falar com uma pessoa" pulam o modelo e mostram o seu
  contato - e, opcionalmente, dão um ping no seu celular por Telegram, webhook ou e-mail, para um lead nunca morrer numa
  aba.
- **Plugins.** `POST /v1/chat` com uma chave bearer, mais `NoClerk.open/ask/close` e eventos `noclerk:*` em `window`.

---

## Início rápido

Você precisa do Node 20+, de uma conta Cloudflare e de uns cinco minutos.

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

Depois:

1. Abra `https://noclerk.<your-subdomain>.workers.dev/app` e entre (`admin` + a senha que você acabou de definir).
2. **Websites → New website** - dê um nome e coloque o seu domínio em *Allowed origin*.
3. **Knowledge** - cole o seu FAQ ou informe `https://yoursite.com/faq` e deixe rastrear 10 páginas.
4. **Embed** - copie o trecho de uma linha para o seu site antes de `</body>`.

```html
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### Implantando pelo build Git da Cloudflare em vez da CLI

O Workers Builds clona o seu repositório, então **`database_id` precisa estar commitado**, e não passado no momento do
deploy:

1. Rode `npm run setup` localmente uma vez - ele reescreve o `wrangler.jsonc` com o id real. Faça commit desse arquivo.
2. No painel: **Workers → your worker → Settings → Variables and Secrets** adicione `ADMIN_PASSWORD` (criptografado) e
   `ADMIN_USER` se quiser outro nome. Segredos de `wrangler secret put` não existem num ambiente de build novo.
3. Faça push. Se o build ainda disser `D1 binding 'DB' references database … which was not found [code: 10181]`, o
   placeholder `00000000-…` ainda está no `wrangler.jsonc`.

### Domínio próprio (opcional, recomendado)

Workers → your worker → **Settings → Domains & Routes → Add custom domain**, por exemplo `clerk.yoursite.com`, e depois
incorpore a partir dele.

### Escolha do modelo

| Provedor | O que colocar no console | Observações |
|---|---|---|
| **Workers AI** (padrão) | id do modelo, ex. `@cf/qwen/qwen2.5-7b-instruct` | Usa o binding `AI` que já está no `wrangler.jsonc`; cota gratuita de neurons por dia |
| **Compatível com OpenAI** | URL base + chave + modelo | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash` é gratuito), DeepSeek, Groq, OpenRouter, Ollama local |

Não quer o binding `AI`? Apague-o do `wrangler.jsonc` e use um endpoint compatível com OpenAI.

---

## Como uma pergunta é respondida

1. O widget faz POST dos últimos 12 turnos para `/v1/chat` com a chave pública do site.
2. O Worker confere o `Origin` contra a allow-list do site e então conta o visitante contra o teto diário no D1.
3. Recuperação: os tokens da consulta são casados com `LIKE` em SQL (filtro grosso e barato) e depois reordenados com
   BM25 em JS. Os 6 melhores chunks entram num orçamento de contexto de 6 kB.
4. O prompt é montado a partir de: regras internas → suas instruções de dono → contato humano → pares de FAQ → texto da
   fonte.
5. O modelo responde. Se a recuperação não retornou nada, a resposta é forçada para a sua frase de fallback e o widget
   mostra o cartão de hand-off.
6. As duas mensagens são gravadas no D1 (`messages`), e a resposta volta com `sources[]` e uma flag `handoff`.
7. Se `handoff` for true (ou a chamada ao modelo falhar), dispara um fan-out de notificações: Telegram, webhook, e-mail
   - cada um opcional, cada um deduplicado por conversa.

As regras de ancoragem não são sugestões num prompt - são a estrutura: contexto vazio significa "não sei", nunca um
chute.

---

## Configuração

Tudo vive numa coluna JSON por site, editada no console. Os padrões estão em [`src/env.ts`](src/env.ts).

| Grupo | Chaves |
|---|---|
| `brand` | `name`, `avatar` (emoji ou URL de imagem), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (instruções do dono), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### Substituições por página

Um Worker pode servir várias aparências. O que você definir em `window.noclerk` antes do script vence a config salva:

```html
<script>
  window.noclerk = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## Notificações

Abra **Assistant → Ping me**. Nada é obrigatório - escolha os canais que você realmente usa.

| Canal | O que você precisa | Observações |
|---|---|---|
| **Telegram** | token do bot do [@BotFather](https://t.me/BotFather) + seu chat id | Gratuito, instantâneo, funciona no celular; a opção mais confiável para quem opera sozinho |
| **Webhook** | qualquer URL | `POST` JSON. Envia tanto `text` (amigável para Slack) quanto `content` (amigável para Discord), além de `question`, `answer`, `session`, `origin`, `reason` |
| **E-mail** | chave de API do [Resend](https://resend.com) + um endereço `from` verificado | Workers não enviam e-mail direto; o plano gratuito do Resend é 3k/mês |

Dois gatilhos, ambos opcionais: **no hand-off** (o visitante pediu uma pessoa, ou nada correspondeu) e **em erros do
modelo**. `windowMinutes` (padrão 10) evita que um visitante falante vire um pager - um ping por conversa por janela.

Exemplo de payload:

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

- Sem chave bearer, envie `{"key":"pk_…","messages":[…]}` pelo navegador; a allow-list de `Origin` se aplica.
- As chaves de API são criadas em **API & plugins**, guardadas como hashes SHA-256 e limitadas por visitante por dia.
- Erros são JSON: `{"error":"…"}` com 400 / 401 / 403 / 429 / 502.

### `GET /v1/site/:key` - configuração pública (credenciais removidas)
### `GET /v1/health` - `{"ok":true,"name":"noclerk","version":"0.1.0"}`

### Runtime do widget

```js
NoClerk.open(); NoClerk.close(); NoClerk.toggle();
NoClerk.ask('What are your hours?');   // opens + sends
NoClerk.reset();                       // clears the transcript
NoClerk.config();                      // the resolved config
```

Eventos em `window`: `noclerk:open`, `noclerk:close`, `noclerk:message`, `noclerk:reply`, `noclerk:error`.

---

## Modelo de segurança

- **Uma credencial.** `ADMIN_PASSWORD` (mais o opcional `ADMIN_USER`, padrão `admin`) é definida com
  `wrangler secret put` ou pelo painel. As sessões são cookies HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`, 7 dias),
  assinados com `SESSION_SECRET` se existir.
- **Freio de força bruta.** 8 logins falhos por IP por minuto, dentro do isolate.
- **Allow-list de origin** por site. Vazio significa "qualquer origin" - ok enquanto testa, restrinja antes de lançar.
- **Limites de taxa.** `perIpPerDay` perguntas por visitante, contadas no D1; `maxInputChars` limita o entupimento de
  prompt.
- **Armazenamento de chaves.** As chaves do widget são públicas por design (`pk_…`). As chaves de plugin são guardadas
  com hash. As chaves de API do modelo e os segredos de notificação ficam na sua própria linha do D1, são removidas de
  toda resposta pública e nunca chegam a um navegador.
- **Superfície do prompt.** O texto do visitante é truncado e passado apenas como turnos de usuário; o prompt de sistema
  é montado no servidor e nunca volta para o navegador.

O que o Worker envia para fora: a pergunta, os chunks recuperados e as suas instruções vão para o provedor de modelo que
você configurou; o texto do hand-off vai para os canais que você configurou. Nada mais. Sem analytics, sem telemetria.

---

## Custo

| Peça | Realidade do plano gratuito |
|---|---|
| Workers | 100 mil requisições/dia |
| D1 | armazenamento do plano gratuito + leituras de linhas diárias; alguns milhares de chunks e algumas centenas de perguntas por dia cabem com folga |
| Workers AI | 10.000 neurons/dia - algumas centenas de respostas curtas; confira no painel a taxa do seu modelo |
| Assets do navegador | servidos pelos assets estáticos do Workers, sem serviço extra |
| Notificações | Telegram e webhooks são gratuitos; e-mail pelo plano gratuito do Resend |

Teto prático no plano gratuito: um site pessoal ou uma loja pequena fazendo de dezenas a poucas centenas de perguntas
por dia. Acima disso, o Workers Paid é $5/mês e o código não muda.

---

## Solução de problemas

| Sintoma | Causa / correção |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | O `wrangler.jsonc` ainda tem o placeholder todo de zeros. Rode `npm run setup`, faça commit do arquivo, redeploy (veja a seção sobre build Git acima). |
| O console diz *Could not load sites* / `no such table` | Schema não aplicado: `npm run db:remote`. |
| O login sempre falha | `ADMIN_PASSWORD` não está definida. `wrangler secret put ADMIN_PASSWORD`, ou adicione no painel para builds Git. |
| Selo `No AI binding`, respostas 500 | O binding `ai` está faltando ou a conta não tem Workers AI. Adicione `"ai": { "binding": "AI" }` ou troque para um modelo compatível com OpenAI. |
| O widget responde `origin not allowed` | Preencha **Allowed origin** com o(s) origin(s) exatos do site, separados por vírgula, sem barra no final. |
| `429 Daily limit reached` | `limits.perIpPerDay` atingido (ou você está atrás de um IP compartilhado). Aumente em **Assistant → Guard rails**. |
| As respostas ignoram páginas novas | A indexação é por site: confira a contagem de documentos em **Knowledge** e faça uma pergunta que compartilhe palavras com a página. |

---

## Desenvolvimento local

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, NOCLERK_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 end-to-end checks against the running Worker
```

`NOCLERK_MOCK=1` troca o modelo por um eco local que cita o contexto recuperado, então você desenvolve o console e o
widget sem chave de API e sem rede. `npm run build` só é necessário antes do `deploy` - o Vite emite o console em
`public/app`, que o Wrangler envia como assets estáticos.

Estrutura do projeto:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        setup, migrate, smoke
```

---

## Roadmap

- [ ] Respostas em streaming (SSE) e um indicador de digitação que acompanha os tokens reais
- [ ] Importação de `sitemap.xml`, e um botão "recrawl" que faz diff das páginas alteradas
- [ ] Botões de feedback (👍/👎) guardados no D1, alimentando uma visão de "piores respostas"
- [ ] i18n do console (zh-CN primeiro)
- [ ] Presets de payload para Slack / Feishu em cima do webhook genérico
- [ ] Mais presets de widget, além de um JSON de tema documentado para as pessoas compartilharem aparências

PRs são bem-vindos - especialmente melhorias no tokenizador, adaptadores de provedor e traduções.

---

## Contribuindo

Leia [CONTRIBUTING.md](CONTRIBUTING.md) e [SECURITY.md](SECURITY.md). As traduções do console são rastreadas como
arquivos `README.<lang>.md`: copie o em inglês, traduza a prosa, não mexa nos blocos de código.

## Licença

MIT. Use, faça fork, venda para os seus clientes - só mantenha o aviso de copyright.