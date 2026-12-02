<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - 웹사이트를 위한 마스코트 컨시어지" width="100%" />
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
  <b>다른 언어로 읽기:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**방문자는 설명서를 읽지 않습니다. 마스코트에게 말을 겁니다.** Site-Mascot은 사이트 구석에 마스코트 형태의
컨시어지를 세워 둡니다 - 마우스를 올리기 전까지는 반쯤 숨어 있다가 미끄러져 나오고, 지정한 페이지에서만
*근거를 찾아* 답합니다.

Cloudflare Worker 하나. D1 데이터베이스 하나. 관리할 수 있는 만큼의 마스코트와 사이트, AI 프로바이더.
벡터 스토어도, 큐도, 매달 나가는 청구서도 없습니다.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (mascots, pages, FAQ, providers)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

<p align="center">
  <a href="https://luvchippy.github.io/Site-Mascot/docs/"><img alt="배포 문서 읽기" src="https://img.shields.io/badge/📘_Deployment_docs-CLI_%2B_dashboard-4f46e5?style=for-the-badge" height="30" /></a>
</p>

---

## 왜 만들었나

모든 "AI 지원" 제품은 지식 베이스를 자기 서버에, 자기 위젯 뒤에, 자기 디자인 결정 아래 두는 대가로 월 $19-99를
요구합니다. 개인 사이트나 스튜디오 페이지, 개성이 있는 작은 상점을 운영한다면 필요한 건 세 가지입니다. *당신의*
페이지에서 나온 답, *당신의* 사이트처럼 보이는 마스코트, 트래픽이 적을 때는 청구서가 없는 것.

| | Site-Mascot | 호스팅 챗봇 |
|---|---|---|
| 월 비용 | **무료 티어에서 $0** | $19 - $99 |
| 지식이 저장되는 곳 | **당신의 D1 데이터베이스** | 그들의 클라우드 |
| 마스코트 성격 | **사이트마다, 완전히 편집 가능** | 대개 하나의 목소리 |
| AI 프로바이더 | **교체하거나 공유, 어떤 엔드포인트든** | 그들의 선택 |
| 핸드오프 알림 | **Telegram / 웹훅 / 이메일, 모두 당신 것** | 그들의 연동 목록 |
| 모든 줄을 읽을 수 있나? | **예, MIT** | 아니요 |

---

## 스크린샷

| 마스코트 - 카드 스택 | AI 프로바이더 |
|---|---|
| ![마스코트](docs/console-mascots.png) | ![프로바이더](docs/console-providers.png) |

| 다크 모드 | 제자리에 놓인 마스코트 |
|---|---|
| ![다크 모드](docs/console-mascots-dark.png) | ![위젯](docs/widget-open.png) |

---

## 무엇을 얻나

- **마스코트도 여럿, 사이트도 여럿.** 마스코트마다 저마다의 이름, 아바타, 강조 색, 목소리, 허용 오리진, 한 줄짜리
  임베드 코드를 가집니다. 콘솔은 카드 스택입니다: 마스코트 → 사이트 → 두뇌 → 스니펫.
- **프로바이더는 필드가 아니라 목록입니다.** Workers AI와 OpenAI 호환 엔드포인트(Zhipu, DeepSeek, Groq,
  OpenRouter, Ollama)를 나란히 두고, 마스코트마다 어느 것을 쓸지 지정합니다. 키 하나로 마스코트 여럿.
- **그녀가 써도 되는 지식.** URL을 크롤링하고(같은 사이트 링크 1단계), 텍스트를 붙여넣거나 FAQ 쌍을 작성합니다.
  D1에 청크로 나뉘어 저장되고 BM25로 순위가 매겨집니다 - 임베딩도, 벡터 데이터베이스도, 질의당 비용도 없습니다.
- **중국어/영어 혼합 토크나이저.** CJK 구간은 유니그램 + 바이그램으로, 라틴 단어는 가벼운 스테밍을 거쳐 통째로
  인덱싱되므로 "return"이라고 묻는 질문이 "Returns"라고 적힌 페이지를 만납니다.
- **반쯤 숨은 런처.** 그녀는 화면 밖에 반쯤 나와 기다리다 마우스를 올리면 미끄러져 나옵니다. 위치, 크기, 오프셋,
  강조 색, 아바타, 애니메이션, 패널 너비, 모서리 반경, 알림음, 읽지 않음 배지: 모두 설정이며 재빌드가 필요 없습니다.
- **OS가 아니라 페이지를 읽는 자동 테마.** `auto`에서 위젯은 페이지 배경 밝기를 샘플링하므로 어두운 패널이 흰
  사이트에 얹히는 일(혹은 그 반대)이 없습니다.
- **진짜 콘솔** - `/app`, 라이트와 다크, Worker 시크릿으로 잠근 비밀번호 게이트.
- **체감되는 핸드오프.** 환불, 법적 문의, "사람과 이야기하고 싶어요": 모델을 건너뛰고 당신의 연락처를 보여 주며
  Telegram, 웹훅, 메일함으로 알립니다 - 대화 단위로 중복을 제거합니다.
- **플러그인.** 베어러 키를 쓰는 `POST /v1/chat`, 그리고 `siteMascot.open/ask/close`와 `sitemascot:*` 이벤트.

---

## 빠른 시작

모든 리소스는 직접 만듭니다 - 이 저장소는 당신의 Cloudflare 계정을 건드리지 않습니다. 첫 배포는 실패하거나
(혹은 데이터베이스 없이 배포되거나) 할 테니 에러를 읽어 보세요. 그게 의도된 경로입니다.

**출력과 스크린샷이 포함된 전체 안내: [docs 사이트](https://luvchippy.github.io/Site-Mascot/docs/)**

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

그다음 `https://site-mascot.<your-subdomain>.workers.dev/app`을 열고, 로그인해서 **AI 프로바이더**를 추가하고,
**마스코트**를 만들고, 그녀의 **지식**을 인덱싱한 뒤, 임베드 스니펫을 복사합니다.

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- CLI 경로: [`docs/cloudflare-cli.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- 대시보드 경로(터미널 없이): [`docs/cloudflare-dashboard.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### 변수와 시크릿

| 이름 | 유형 | 용도 |
|---|---|---|
| `ADMIN_USER` | 일반 변수 | 로그인 이름, 기본값 `admin` |
| `ADMIN_PASSWORD` | **시크릿** | 유일한 자격 증명. `wrangler secret put` 또는 대시보드에서 설정 |
| `SESSION_SECRET` | 시크릿, 선택 | 비밀번호를 교체해도 세션을 유효하게 유지 |

### 모델 프로바이더

| 종류 | 콘솔에 넣을 것 | 비고 |
|---|---|---|
| **Workers AI** | `@cf/…` 모델 id, 예: `@cf/qwen/qwen2.5-7b-instruct` | `ai` 바인딩의 주석을 해제해야 합니다. 매일 무료 할당량, 키 불필요 |
| **OpenAI 호환** | base URL + 키 + 모델 | Zhipu `https://open.bigmodel.cn/api/paas/v4` (`glm-4-flash`는 무료), DeepSeek, Groq, OpenRouter, 로컬 Ollama |

---

## 질문에 답하는 방식

1. 위젯이 최근 12턴을 사이트 공개 키와 함께 `/v1/chat`으로 POST합니다.
2. Worker가 마스코트의 허용 목록과 `Origin`을 대조한 다음, D1의 일일 한도와 방문자를 비교합니다.
3. 검색: 질의 토큰을 `lower(body)`에 대한 SQL `LIKE`로 매칭하고(값싼 거친 필터), JS의 BM25로 다시 순위를
   매깁니다. 상위 6개 청크가 6 kB 컨텍스트 예산에 담깁니다.
4. 프롬프트는 다음 순서로 조립됩니다: 내장 규칙 → 오너 지시 → 사람 연락처 → FAQ 쌍 → 소스 텍스트.
5. 해당 마스코트에 배정된 모델이 답합니다. 검색이 아무것도 찾지 못하면 답변은 폴백 문구로 강제되고 위젯은
   핸드오프 카드를 보여 줍니다.
6. 두 메시지 모두 D1(`messages`)에 남고, 응답에는 `sources[]`와 `handoff` 플래그가 실립니다.
7. 핸드오프(또는 프로바이더 오류) 시 알림이 퍼집니다: Telegram, 웹훅, 이메일 - 각각 선택 사항이고 대화 단위로
   쿨다운됩니다.

근거 규칙은 프롬프트 안의 권고가 아니라 구조 자체입니다. 컨텍스트가 비어 있다면 "모르겠습니다"이고, 추측은
결코 아닙니다.

---

## 설정

모든 것이 마스코트당 하나의 JSON 컬럼에 들어 있고 콘솔에서 편집합니다. 기본값은 [`src/env.ts`](src/env.ts)에 있습니다.

| 그룹 | 키 |
|---|---|
| `brand` | `name`, `avatar`(이모지 또는 이미지 URL), `accent`, `theme`(`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation`(`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system`(오너 지시), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | 인라인 폴백: `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens`(공유 프로바이더가 배정되지 않았을 때 사용) |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### 페이지별 오버라이드

Worker 하나가 여러 모습을 서빙할 수 있습니다. 스크립트보다 먼저 `window.siteMascot`에 설정한 값은 저장된
설정을 이깁니다:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## 알림

**Assistant → Ping me**를 엽니다. 필수 항목은 없습니다 - 실제로 쓰는 채널만 고르세요.

| 채널 | 필요한 것 | 비고 |
|---|---|---|
| **Telegram** | [@BotFather](https://t.me/BotFather)의 봇 토큰 + 당신의 chat id | 무료, 즉시, 휴대폰에서 동작 |
| **웹훅** | 아무 URL | JSON `POST`, `text`(Slack)와 `content`(Discord)를 함께 보냄 |
| **이메일** | [Resend](https://resend.com) API 키 + 인증된 `from` | Workers는 메일을 직접 보낼 수 없습니다. 무료 티어는 월 3k |

트리거는 두 가지, 둘 다 선택 사항입니다: **핸드오프 시**와 **모델 오류 시**. `windowMinutes`(기본 10)는 수다스러운
방문자 한 명이 호출기가 되지 않게 막습니다.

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

- 베어러 키가 없으면 브라우저에서 `{"key":"pk_…","messages":[…]}`를 보냅니다. `Origin` 허용 목록이 적용됩니다.
- API 키는 **API & plugins**에서 만들고, SHA-256 해시로 저장되며, 방문자당 하루 단위로 속도가 제한됩니다.
- 에러는 JSON입니다: `{"error":"…"}`와 400 / 401 / 403 / 429 / 503.

### `GET /v1/site/:key` - 공개 설정 (자격 증명 제거)
### `GET /v1/health` - `{"ok":true,"name":"Site-Mascot","version":"0.1.0","database":true,"ai":true}`

### 위젯 런타임

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');
SiteMascot.reset();
SiteMascot.config();
```

`window`의 이벤트: `sitemascot:open`, `sitemascot:close`, `sitemascot:message`, `sitemascot:reply`,
`sitemascot:error`.

---

## 보안 모델

- **자격 증명은 하나.** `ADMIN_PASSWORD`(+ 선택 `ADMIN_USER`)는 Worker 시크릿입니다. 세션은 HMAC-SHA256 쿠키
  (`HttpOnly`, `SameSite=Lax`, 7일)이고, `SESSION_SECRET`이 있으면 그것으로 서명합니다.
- **무차별 대입 스로틀.** IP당 분당 로그인 실패 8회, 아이솔레이트 내부에서.
- **마스코트별 Origin 허용 목록.** 비워 두면 "모든 오리진"입니다 - 테스트 중에는 괜찮지만 출시 전에 좁히세요.
- **속도 제한.** D1에서 방문자당 `perIpPerDay` 질문 수. `maxInputChars`는 프롬프트 채우기를 제한합니다.
- **키 저장.** 위젯 키는 설계상 공개입니다(`pk_…`). 플러그인 키는 해시로 저장됩니다. 모델 API 키와 알림
  시크릿은 당신의 D1 행에 있고, 모든 공개 응답에서 제거되며, 브라우저에 도달하지 않습니다.
- **프롬프트 표면.** 방문자 텍스트는 잘려서 사용자 턴으로만 전달됩니다. 시스템 프롬프트는 서버에서 만들어집니다.

Worker가 박스 밖으로 보내는 것: 질문, 검색된 청크, 당신의 지시를 설정한 모델 프로바이더로; 핸드오프 텍스트를
설정한 채널로. 그 외에는 없습니다. 분석도, 텔레메트리도 없습니다.

---

## 비용

| 항목 | 무료 플랜의 현실 |
|---|---|
| Workers | 하루 100k 요청 |
| D1 | 무료 티어 저장소 + 일일 행 읽기 |
| Workers AI | 하루 10,000 뉴런(짧은 답변 수백 개) |
| 정적 자산 | Workers 정적 자산이 서빙 |
| 알림 | Telegram과 웹훅은 무료, 이메일은 Resend 무료 티어 |

현실적인 상한: 하루 수십에서 백여 개 수준의 질문을 받는 개인 사이트나 작은 상점. 그 이상은 Workers Paid
월 $5이고 코드는 바뀌지 않습니다.

---

## 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | 바인딩을 연결하기 전에 배포했습니다. D1을 만들고, id를 붙여 넣고, `d1_databases`의 주석을 풀고, 다시 배포하세요. |
| 콘솔에 "this Worker has no database yet" 표시 | 같은 원인이며 빌드 시점이 아니라 런타임에 잡힌 경우입니다 - 안내문이 문서로 연결됩니다. |
| `no such table: sites` | 스키마 미적용: `npm run db:remote`. |
| 로그인이 계속 실패 | `ADMIN_PASSWORD` 미설정. 시크릿(CLI) 또는 Variables and Secrets(대시보드). |
| `No AI binding` 배지 | `ai` 바인딩이 주석 처리됨 - 주석을 풀거나 OpenAI 호환 프로바이더를 쓰세요. |
| 답변이 특정 페이지를 무시 | 인덱싱되지 않음: Knowledge 탭 → 문서 수를 확인하고, 같은 표현을 쓰는 질문을 던져 보세요. |
| `origin not allowed` | *Allowed origin*에 정확한 오리진을 쉼표로 구분해 채우세요. 끝에 슬래시는 없이. |
| `429 Daily limit reached` | `limits.perIpPerDay` 초과 - Assistant → Guard rails에서 올리세요. |

---

## 로컬 개발

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 end-to-end checks against the running Worker
```

`npm run dev`는 `wrangler.dev.jsonc`(더미 데이터베이스 id, 모의 모델)를 사용하므로 Cloudflare 계정 없이도
여기저기 눌러 볼 수 있습니다. 배포는 항상 `wrangler.jsonc`를 읽습니다.

프로젝트 구조:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
docs/           GitHub Pages: landing + deployment guides
migrations/     D1 schema (0001 init, 0002 notify, 0003 providers)
scripts/        migrate, smoke
```

---

## 로드맵

- [ ] 스트리밍 답변(SSE)과 실제 토큰에 맞춰지는 타이핑 표시기
- [ ] `sitemap.xml` 가져오기, 그리고 변경된 페이지를 비교하는 "다시 크롤링" 버튼
- [ ] D1에 저장되는 피드백 버튼(👍/👎), "최악의 답변" 뷰로 연결
- [ ] 콘솔 다국어 지원(zh-CN 우선)
- [ ] 사람들이 JSON으로 공유할 수 있는 마스코트 프리셋(아바타, 팔레트, 목소리)
- [ ] 일반 웹훅 위에 얹는 Slack / Feishu 페이로드 프리셋

PR 환영합니다 - 특히 토크나이저 개선, 프로바이더 어댑터, 번역.

---

## 기여하기

[CONTRIBUTING.md](CONTRIBUTING.md)와 [SECURITY.md](SECURITY.md)를 읽어 보세요. 이 README의 번역본은 옆에
`README.<lang>.md`로 있으며, 영어본을 복사해 산문만 번역하고 코드 블록은 그대로 둡니다.

## 라이선스

MIT. 쓰고, 포크하고, 고객에게 팔아도 됩니다 - 저작권 고지만 유지하세요.