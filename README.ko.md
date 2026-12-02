<div align="center">
  <img src="docs/banner.svg" alt="noclerk - 웹사이트를 위한 AI 점원" width="100%" />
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
  <b>다른 언어로 읽기:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**방문자는 FAQ를 읽지 않습니다. 질문합니다.** noclerk는 사이트 가장자리에 반쯤 숨어 앉아 있는 작은 AI 점원입니다.
지정한 페이지만 *근거로* 답하고, 방문자가 사람을 필요로 하면 알려 줍니다.

Cloudflare Worker 하나. D1 데이터베이스 하나. 벡터 스토어도, 큐도, 크론도, 매달 나가는 청구서도 없습니다.

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## 왜 만들었나

모든 "AI 지원" 제품은 지식 베이스를 자기 서버에, 자기 위젯 뒤에, 자기 디자인 결정 아래 두는 대가로 월 $19–99를
요구합니다. 개인 사이트나 스튜디오 페이지, 작은 상점을 운영한다면 필요한 건 세 가지입니다. *당신의* 페이지에서
답할 것, *당신의* 사이트처럼 보일 것, 트래픽이 적을 때 비용이 들지 않을 것.

noclerk는 바로 그 세 가지이며, 오후 한나절이면 다 읽을 수 있는 약 4k 줄입니다.

| | noclerk | 호스팅 챗봇 |
|---|---|---|
| 월 비용 | **무료 티어에서 $0** | $19 – $99 |
| 지식이 저장되는 곳 | **당신의 D1 데이터베이스** | 그들의 클라우드 |
| 위젯 디자인 | 설정 + 페이지별 오버라이드 | 대개 고정 |
| 핸드오프 알림 | **Telegram / 웹훅 / 이메일, 모두 당신 것** | 그들의 연동 목록 |
| 플러그인 표면 | **공개 HTTP API + window 이벤트** | 벤더 SDK |
| 모든 줄을 읽을 수 있나? | **예, MIT** | 아니요 |

---

## 스크린샷

| 콘솔 - 어시스턴트 및 실시간 미리보기 | 위젯, 열린 상태 |
|---|---|
| ![콘솔](docs/console-assistant.png) | ![위젯](docs/widget-open.png) |

| 지식 | 룩 & 필 |
|---|---|
| ![지식](docs/console-knowledge.png) | ![룩](docs/console-look.png) |

---

## 무엇을 얻나

- **당신의 페이지에서 가져온 지식.** URL을 크롤링하고(같은 사이트 링크 1단계), 텍스트를 붙여넣거나 FAQ 쌍을
  작성합니다. 모든 내용은 D1에 청크로 나뉘어 저장되고 BM25로 정렬됩니다 - 임베딩도, 벡터 데이터베이스도,
  질의당 비용도 없습니다.
- **중국어/영어 혼합 토크나이저.** CJK 구간은 유니그램 + 바이그램으로, 라틴 단어는 통째로 인덱싱합니다. 중국어
  질문이 형태소 분석 라이브러리 없이 중국어 페이지를 검색합니다.
- **반쯤 숨은 런처.** 버블은 화면 밖에 반쯤 대기하다가 호버하면 미끄러져 나옵니다. 위치, 크기, 오프셋, 강조색,
  아바타, 애니메이션, 패널 너비, 모서리 반경, 사운드, 읽지 않음 배지, "답변 출처" 칩까지 전부 설정이며 재빌드가
  필요 없습니다.
- **OS가 아니라 페이지를 읽는 자동 테마.** `auto`에서 위젯은 페이지 배경 밝기를 샘플링하므로, 어두운 패널이 흰
  사이트에 얹히는 일(혹은 그 반대)이 없습니다.
- **`/app`의 진짜 콘솔** - Worker 시크릿으로 잠근 비밀번호, HMAC 서명 쿠키, 브루트포스 스로틀. 프롬프트, 톤,
  언어, 핸드오프 이메일, 모델 키, 속도 제한, 라이브 iframe 미리보기, 임베드 스니펫.
- **체감되는 핸드오프.** 환불 / 법무 / "사람과 대화하고 싶다" 질문은 모델을 건너뛰고 당신의 연락처를 노출하며,
  선택적으로 Telegram, 웹훅, 이메일로 폰을 울립니다. 리드가 탭 속에서 죽는 일이 없습니다.
- **플러그인.** 베어러 키를 쓰는 `POST /v1/chat`, 그리고 `window`의 `NoClerk.open/ask/close`와 `noclerk:*` 이벤트.

---

## 빠른 시작

Node 20+, Cloudflare 계정, 그리고 약 5분이 필요합니다.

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

그다음:

1. `https://noclerk.<your-subdomain>.workers.dev/app`를 열고 로그인합니다(`admin` + 방금 설정한 비밀번호).
2. **Websites → New website** - 이름을 정하고 *Allowed origin*에 도메인을 넣습니다.
3. **Knowledge** - FAQ를 붙여넣거나 `https://yoursite.com/faq`를 넣고 10개 페이지까지 크롤링하게 합니다.
4. **Embed** - 한 줄짜리 스니펫을 사이트의 `</body>` 앞에 복사합니다.

```html
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### CLI 대신 Cloudflare의 Git 빌드로 배포하기

Workers Builds는 저장소를 클론하므로 **`database_id`가 커밋되어 있어야** 하며, 배포 시점에 넘길 수 없습니다:

1. 로컬에서 한 번 `npm run setup`을 실행합니다 - 실제 id로 `wrangler.jsonc`를 다시 씁니다. 그 파일을 커밋하세요.
2. 대시보드에서 **Workers → your worker → Settings → Variables and Secrets**에 `ADMIN_PASSWORD`(암호화)를
   추가하고, 다른 이름을 쓰려면 `ADMIN_USER`도 추가합니다. `wrangler secret put`으로 넣은 시크릿은 새 빌드
   환경에 존재하지 않습니다.
3. 푸시합니다. 그래도 빌드가 `D1 binding 'DB' references database … which was not found [code: 10181]`라고 하면,
   자리표시자 `00000000-…`가 아직 `wrangler.jsonc`에 남아 있는 것입니다.

### 커스텀 도메인 (선택, 권장)

Workers → your worker → **Settings → Domains & Routes → Add custom domain**, 예: `clerk.yoursite.com`. 그다음 그
주소에서 임베드하세요.

### 모델 선택

| 제공자 | 콘솔에 넣을 값 | 비고 |
|---|---|---|
| **Workers AI** (기본) | 모델 id, 예: `@cf/qwen/qwen2.5-7b-instruct` | `wrangler.jsonc`에 이미 있는 `AI` 바인딩을 사용합니다. 일일 무료 뉴런 한도가 있습니다 |
| **OpenAI 호환** | base URL + key + 모델 | Zhipu `https://open.bigmodel.cn/api/paas/v4`(`glm-4-flash`는 무료), DeepSeek, Groq, OpenRouter, 로컬 Ollama |

`AI` 바인딩이 필요 없나요? `wrangler.jsonc`에서 지우고 OpenAI 호환 엔드포인트를 대신 쓰면 됩니다.

---

## 질문이 처리되는 방식

1. 위젯이 사이트의 공개 키와 함께 마지막 12개 턴을 `/v1/chat`으로 POST합니다.
2. Worker가 `Origin`을 사이트 허용 목록과 대조한 뒤, D1의 일일 한도에 대해 방문자를 카운트합니다.
3. 검색: 질의 토큰을 SQL `LIKE`로 매칭하고(저렴한 1차 필터), JS에서 BM25로 재정렬합니다. 상위 6개 청크가
   6 kB 컨텍스트 예산에 담깁니다.
4. 프롬프트는 내장 규칙 → 소유자 지시 → 사람 연락처 → FAQ 쌍 → 원문 텍스트 순으로 조립됩니다.
5. 모델이 답합니다. 검색 결과가 비어 있으면 답은 당신의 폴백 문구로 강제되고, 위젯은 핸드오프 카드를
   보여줍니다.
6. 두 메시지 모두 D1(`messages`)에 저장되고, 답은 `sources[]`와 `handoff` 플래그와 함께 돌아옵니다.
7. `handoff`가 true이거나(또는 모델 호출이 실패하면) 알림 팬아웃이 발동합니다: Telegram, 웹훅, 이메일 - 각각
   선택 사항이고, 대화별로 중복이 제거됩니다.

근거 규칙은 프롬프트 속 제안이 아니라 구조입니다 - 빈 컨텍스트는 "모릅니다"를 뜻하며, 추측이 아닙니다.

---

## 설정

모든 설정은 사이트별 JSON 컬럼 하나에 있고 콘솔에서 편집합니다. 기본값은 [`src/env.ts`](src/env.ts)에 있습니다.

| 그룹 | 키 |
|---|---|
| `brand` | `name`, `avatar` (이모지 또는 이미지 URL), `accent`, `theme` (`auto` / `light` / `dark`) |
| `launcher` | `side`, `bottom`, `size`, `peek`, `animation` (`slide` / `scale` / `fade`), `speed` |
| `panel` | `width`, `radius`, `title`, `subtitle`, `greeting`, `placeholder`, `sound`, `notify`, `sources`, `autoOpen`, `autoOpenDelay` |
| `prompt` | `system` (소유자 지시), `tone`, `language`, `fallback`, `handoff` |
| `contact` | `email`, `url`, `label` |
| `model` | `provider`, `baseUrl`, `apiKey`, `model`, `temperature`, `maxTokens` |
| `notify` | `enabled`, `onHandoff`, `onError`, `webhook`, `telegramToken`, `telegramChat`, `emailTo`, `emailFrom`, `resendKey`, `windowMinutes` |
| `limits` | `perIpPerDay`, `maxInputChars` |

### 페이지별 오버라이드

하나의 Worker가 여러 룩을 서빙할 수 있습니다. 스크립트보다 먼저 `window.noclerk`에 설정한 값은 저장된 설정을
이깁니다:

```html
<script>
  window.noclerk = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://noclerk.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## 알림

**Assistant → Ping me**를 엽니다. 필수 항목은 없습니다 - 실제로 쓰는 채널만 고르세요.

| 채널 | 필요한 것 | 비고 |
|---|---|---|
| **Telegram** | [@BotFather](https://t.me/BotFather)의 봇 토큰 + 당신의 chat id | 무료, 즉시, 폰에서 동작. 1인 운영자에게 가장 믿을 만한 선택 |
| **웹훅** | 아무 URL | JSON `POST`. `text`(Slack 친화)와 `content`(Discord 친화)를 모두 보내고, `question`, `answer`, `session`, `origin`, `reason`도 함께 보냅니다 |
| **이메일** | [Resend](https://resend.com) API 키 + 검증된 `from` 주소 | Workers는 직접 메일을 보낼 수 없습니다. Resend 무료 티어는 월 3k |

트리거는 두 가지, 둘 다 선택 사항입니다: **핸드오프 시**(방문자가 사람을 요청했거나 아무것도 매칭되지 않음)와
**모델 오류 시**. `windowMinutes`(기본 10)는 수다스러운 방문자 한 명이 호출기가 되는 것을 막습니다 - 대화당
윈도우당 한 번의 핑.

페이로드 예시:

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

- 베어러 키가 없으면 브라우저에서 `{"key":"pk_…","messages":[…]}`를 대신 보내세요. `Origin` 허용 목록이 적용됩니다.
- API 키는 **API & plugins**에서 생성되고 SHA-256 해시로 저장되며, 방문자당 일일 속도 제한이 적용됩니다.
- 오류는 JSON입니다: `{"error":"…"}`와 400 / 401 / 403 / 429 / 502.

### `GET /v1/site/:key` - 공개 설정 (자격 증명 제거)
### `GET /v1/health` - `{"ok":true,"name":"noclerk","version":"0.1.0"}`

### 위젯 런타임

```js
NoClerk.open(); NoClerk.close(); NoClerk.toggle();
NoClerk.ask('What are your hours?');   // opens + sends
NoClerk.reset();                       // clears the transcript
NoClerk.config();                      // the resolved config
```

`window`의 이벤트: `noclerk:open`, `noclerk:close`, `noclerk:message`, `noclerk:reply`, `noclerk:error`.

---

## 보안 모델

- **자격 증명 하나.** `ADMIN_PASSWORD`(그리고 선택적 `ADMIN_USER`, 기본 `admin`)를 `wrangler secret put` 또는
  대시보드로 설정합니다. 세션은 HMAC-SHA256 쿠키(`HttpOnly`, `SameSite=Lax`, 7일)이며, `SESSION_SECRET`이 있으면
  그 값으로 서명합니다.
- **브루트포스 스로틀.** IP당 분당 로그인 실패 8회, 격리 프로세스 안에서 처리합니다.
- **사이트별 Origin 허용 목록.** 비어 있으면 "모든 origin" - 테스트 중에는 괜찮지만 출시 전에 조이세요.
- **속도 제한.** 방문자당 `perIpPerDay`개 질문을 D1에서 카운트하고, `maxInputChars`가 프롬프트 채우기를 막습니다.
- **키 저장.** 위젯 키는 설계상 공개입니다(`pk_…`). 플러그인 키는 해시로 저장됩니다. 모델 API 키와 알림
  시크릿은 당신의 D1 행에 있고, 모든 공개 응답에서 제거되며 브라우저에 도달하지 않습니다.
- **프롬프트 표면.** 방문자 텍스트는 잘려서 사용자 턴으로만 전달되고, 시스템 프롬프트는 서버에서 만들어지며
  브라우저로 되돌아가지 않습니다.

Worker가 외부로 내보내는 것: 질문, 검색된 청크, 당신의 지시는 당신이 설정한 모델 제공자에게 갑니다. 핸드오프
텍스트는 당신이 설정한 채널로 갑니다. 그 외에는 없습니다. 분석도, 텔레메트리도 없습니다.

---

## 비용

| 구성 요소 | 무료 플랜의 실제 |
|---|---|
| Workers | 일 100k 요청 |
| D1 | 무료 티어 저장소 + 일일 행 읽기; 몇천 개 청크와 하루 몇백 개 Q&A는 여유 있게 들어갑니다 |
| Workers AI | 일 10,000 뉴런 - 짧은 답변 몇백 개; 모델별 한도는 대시보드에서 확인하세요 |
| 브라우저 자산 | Workers 정적 자산이 서빙하며 추가 서비스가 없습니다 |
| 알림 | Telegram과 웹훅은 무료, 이메일은 Resend 무료 티어 |

무료 티어의 실질적 상한: 하루 수십에서 수백 개 수준의 질문을 처리하는 개인 사이트나 작은 상점. 그 이상이면
Workers Paid가 월 $5이고 코드는 바뀌지 않습니다.

---

## 문제 해결

| 증상 | 원인 / 해결 |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | `wrangler.jsonc`에 아직 0으로 채워진 자리표시자가 있습니다. `npm run setup`을 실행하고 파일을 커밋한 뒤 재배포하세요(위 Git 빌드 섹션 참고). |
| 콘솔이 *Could not load sites* / `no such table`이라고 함 | 스키마가 적용되지 않았습니다: `npm run db:remote`. |
| 로그인이 계속 실패 | `ADMIN_PASSWORD`가 설정되지 않았습니다. `wrangler secret put ADMIN_PASSWORD`를 쓰거나, Git 빌드라면 대시보드에서 추가하세요. |
| `No AI binding` 알약, 답변은 500 | `ai` 바인딩이 없거나 계정에 Workers AI가 없습니다. `"ai": { "binding": "AI" }`를 추가하거나 OpenAI 호환 모델로 바꾸세요. |
| 위젯이 `origin not allowed`라고 답함 | **Allowed origin**에 정확한 사이트 origin을 쉼표로 구분해 채우세요, 끝 슬래시 없이. |
| `429 Daily limit reached` | `limits.perIpPerDay`에 걸렸습니다(또는 공유 IP 뒤에 있습니다). **Assistant → Guard rails**에서 올리세요. |
| 답변이 새 페이지를 무시함 | 인덱싱은 사이트별입니다: **Knowledge**에서 문서 수를 확인한 뒤, 그 페이지와 표현이 겹치는 질문을 해보세요. |

---

## 로컬 개발

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, NOCLERK_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 end-to-end checks against the running Worker
```

`NOCLERK_MOCK=1`은 모델을 검색된 컨텍스트를 인용하는 로컬 에코로 바꿔 주므로, API 키도 네트워크도 없이 콘솔과
위젯을 개발할 수 있습니다. `npm run build`는 `deploy` 전에만 필요합니다 - Vite가 콘솔을 `public/app`에 출력하고
Wrangler가 이를 정적 자산으로 업로드합니다.

프로젝트 구조:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        setup, migrate, smoke
```

---

## 로드맵

- [ ] 스트리밍 답변(SSE)과 실제 토큰에 맞춰지는 타이핑 인디케이터
- [ ] `sitemap.xml` 가져오기, 그리고 변경된 페이지를 비교하는 "재크롤" 버튼
- [ ] D1에 저장되는 피드백 버튼(👍/👎), "최악의 답변" 뷰로 연결
- [ ] 콘솔 i18n (zh-CN 우선)
- [ ] 일반 웹훅 위에 얹는 Slack / Feishu 페이로드 프리셋
- [ ] 더 많은 위젯 프리셋, 그리고 룩을 공유할 수 있게 문서화된 테마 JSON

PR 환영합니다 - 특히 토크나이저 개선, 제공자 어댑터, 번역.

---

## 기여

[CONTRIBUTING.md](CONTRIBUTING.md)와 [SECURITY.md](SECURITY.md)를 읽어 주세요. 콘솔 번역은 `README.<lang>.md`
파일로 관리합니다: 영어본을 복사해 산문을 번역하고 코드 블록은 그대로 두세요.

## 라이선스

MIT. 사용하고, 포크하고, 클라이언트에게 팔아도 됩니다 - 저작권 고지만 유지하세요.