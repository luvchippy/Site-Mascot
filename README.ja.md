<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - あなたのウェブサイトのためのマスコットコンシェルジュ" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="スター数" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
  <img alt="ライセンス" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="ランタイム" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="実行時依存" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="ドキュメント" src="https://img.shields.io/badge/docs-deploy%20guides-111?style=flat-square" />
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
  <b>この README は他の言語でも読めます:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**訪問者はマニュアルを読みません。マスコットに話しかけるのです。** Site-Mascot は、サイトの隅にマスコット型の
コンシェルジュを置きます - ホバーするまで半分隠れていて - そして彼女は、あなたが指定したページから*だけ*答えます。

Cloudflare Worker は 1 つ。D1 データベースは 1 つ。マスコット、サイト、AI プロバイダーは、把握しきれるだけいくつでも。
ベクトルストアなし、キューなし、毎月の請求書なし。

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (mascots, pages, FAQ, providers)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

<p align="center">
  <a href="https://luvchippy.github.io/Site-Mascot/docs/"><img alt="デプロイドキュメントを読む" src="https://img.shields.io/badge/📘_Deployment_docs-CLI_%2B_dashboard-4f46e5?style=for-the-badge" height="30" /></a>
</p>

---

## なぜこれがあるのか

「AI サポート」と名乗る製品はどれも、月額 $19-99 を払ってあなたのナレッジベースを自社サーバーに置き、自社ウィジェットの
内側に閉じ込め、自社のデザイン判断に従わせようとします。個人サイトやスタジオのページ、あるいは個性のある小さなお店を
運営しているなら、必要なのは 3 つだけです。*自分の*ページからの回答、*自分の*サイトに似合うマスコット、そしてアクセスが
少ないうちは請求書が来ないこと。

| | Site-Mascot | ホスト型チャットボット |
|---|---|---|
| 月額コスト | **無料枠なら $0** | $19 - $99 |
| ナレッジの保存場所 | **あなたの D1 データベース** | 彼らのクラウド |
| マスコットの性格 | **サイトごとに、完全に編集可能** | たいていは 1 つの声 |
| AI プロバイダー | **差し替えも共有も、任意のエンドポイント** | 彼らの選択 |
| ハンドオフ通知 | **Telegram / webhook / メール、すべてあなたのもの** | 彼らの連携リスト |
| 全行を読めますか | **はい、MIT** | いいえ |

---

## スクリーンショット

| マスコット - 積み重ねカード | AI プロバイダー |
|---|---|
| ![マスコット一覧](docs/console-mascots.png) | ![プロバイダー一覧](docs/console-providers.png) |

| ダークモード | 実際に配置したマスコット |
|---|---|
| ![ダークモード](docs/console-mascots-dark.png) | ![ウィジェット](docs/widget-open.png) |

---

## 得られるもの

- **マスコットもサイトもいくつでも。** それぞれに名前、アバター、アクセントカラー、声、許可オリジン、そして 1 行の
  埋め込みコードがあります。コンソールはカードの積み重ねです: マスコット → サイト → ブレイン → スニペット。
- **プロバイダーはフィールドではなくリストです。** Workers AI と、任意の OpenAI 互換エンドポイント（Zhipu、DeepSeek、
  Groq、OpenRouter、Ollama）を並べて保持し、各マスコットを使うべきものに向けられます。キーは 1 つ、マスコットは多数。
- **彼女が使ってよいナレッジ。** URL をクロールする（同一サイトリンクは 1 階層まで）、テキストを貼り付ける、FAQ ペアを
  書く。D1 にチャンク化して BM25 でランク付けします - 埋め込みなし、ベクトルデータベースなし、クエリごとのコストなし。
- **中国語/英語の混在トークナイザー。** CJK の連なりはユニグラム + バイグラムとして、ラテン語の単語は軽いステミングを
  伴ってそのまま索引化されるので、「return」と尋ねる質問が「Returns」と書かれたページに到達します。
- **半分隠れたランチャー。** 画面の半分外で待機し、ホバーでスライドアウトします。位置、サイズ、オフセット、アクセント、
  アバター、アニメーション、パネル幅、角丸、チャイム、未読バッジはすべて設定可能で、再ビルドは不要です。
- **OS ではなくページを読む自動テーマ。** `auto` のとき、ウィジェットはページ背景の明るさをサンプリングするので、
  白いサイトに暗いパネルが載ることはありません（逆も同様）。
- **本物のコンソール**が `/app` に。ライトとダーク、Worker のシークレットによるパスワード保護付きです。
- **体感できるハンドオフ。** 返金、法務的な質問、「人と話したい」: 彼女はモデルを飛ばしてあなたの連絡先を表示し、
  Telegram、webhook、受信箱に通知します - 会話ごとに重複排除されます。
- **プラグイン。** ベアラーキーでの `POST /v1/chat`、そして `siteMascot.open/ask/close` と `sitemascot:*` イベント。

---

## クイックスタート

リソースはすべて自分で作成します - このリポジトリがあなたの Cloudflare アカウントに触れることはありません。最初のデプロイは
失敗する（あるいはデータベースなしでデプロイされる）前提で、エラーを読んでください。それが想定された道筋です。

**出力とスクリーンショット付きの完全な手順: [ドキュメントサイト](https://luvchippy.github.io/Site-Mascot/docs/)**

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

次に `https://site-mascot.<your-subdomain>.workers.dev/app` を開き、サインインし、**AI プロバイダー**を追加し、
**マスコット**を作成し、彼女の**ナレッジ**を索引化し、埋め込みスニペットをコピーします。

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

- CLI の手順: [`docs/cloudflare-cli.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-cli.html)
- ダッシュボードの手順（ターミナル不要）: [`docs/cloudflare-dashboard.html`](https://luvchippy.github.io/Site-Mascot/docs/cloudflare-dashboard.html)

### 変数とシークレット

| 名前 | 種類 | 用途 |
|---|---|---|
| `ADMIN_USER` | 平文の変数 | ログイン名。既定値は `admin` |
| `ADMIN_PASSWORD` | **シークレット** | 唯一の認証情報。`wrangler secret put` またはダッシュボードで設定 |
| `SESSION_SECRET` | シークレット（任意） | パスワードをローテーションしてもセッションを有効に保つ |

### モデルプロバイダー

| 種類 | コンソールに入力するもの | 備考 |
|---|---|---|
| **Workers AI** | `@cf/…` のモデル ID、例: `@cf/qwen/qwen2.5-7b-instruct` | `ai` バインディングのコメント解除が必要。無料の日次枠あり、キー不要 |
| **OpenAI 互換** | ベース URL + キー + モデル | Zhipu `https://open.bigmodel.cn/api/paas/v4`（`glm-4-flash` は無料）、DeepSeek、Groq、OpenRouter、ローカル Ollama |

---

## 質問が回答されるまで

1. ウィジェットは直近 12 ターンを、サイトの公開キーとともに `/v1/chat` に POST します。
2. Worker は `Origin` をマスコットの許可リストと照合し、次に D1 の日次上限に対して訪問者をカウントします。
3. 検索: クエリのトークンは `lower(body)` に対する SQL `LIKE` で照合し（安価な粗いフィルタ）、その後 JS の BM25 で
   再ランク付けします。上位 6 チャンクを 6 kB のコンテキスト予算に詰め込みます。
4. プロンプトは次の順で組み立てます: 組み込みルール → あなたのオーナー指示 → 人間の連絡先 → FAQ ペア → ソーステキスト。
5. そのマスコットに割り当てられたモデルが回答します。検索が何も見つけられなかった場合、回答はあなたのフォールバック文言に
   固定され、ウィジェットはハンドオフカードを表示します。
6. 両方のメッセージは D1（`messages`）に入り、レスポンスには `sources[]` と `handoff` フラグが含まれます。
7. ハンドオフ時（またはプロバイダーエラー時）に通知が展開されます: Telegram、webhook、メール - いずれも任意で、
   それぞれ会話ごとにクールダウンします。

グラウンディングのルールはプロンプト内の提案ではありません - それが構造そのものです。コンテキストが空なら「わかりません」
であり、推測には決してなりません。

---

## 設定

すべてはマスコットごとの 1 つの JSON カラムに収まり、コンソールで編集します。既定値は [`src/env.ts`](src/env.ts) にあります。

| グループ | キー |
|---|---|
| `brand` | `name`、`avatar`（絵文字または画像 URL）、`accent`、`theme`（`auto` / `light` / `dark`） |
| `launcher` | `side`、`bottom`、`size`、`peek`、`animation`（`slide` / `scale` / `fade`）、`speed` |
| `panel` | `width`、`radius`、`title`、`subtitle`、`greeting`、`placeholder`、`sound`、`notify`、`sources`、`autoOpen`、`autoOpenDelay` |
| `prompt` | `system`（オーナー指示）、`tone`、`language`、`fallback`、`handoff` |
| `contact` | `email`、`url`、`label` |
| `model` | インラインのフォールバック: `provider`、`baseUrl`、`apiKey`、`model`、`temperature`、`maxTokens`（共有プロバイダーが割り当てられていないときに使用） |
| `notify` | `enabled`、`onHandoff`、`onError`、`webhook`、`telegramToken`、`telegramChat`、`emailTo`、`emailFrom`、`resendKey`、`windowMinutes` |
| `limits` | `perIpPerDay`、`maxInputChars` |

### ページごとの上書き

1 つの Worker で複数の見た目を提供できます。スクリプトより前に `window.siteMascot` へ設定した内容は、保存された設定より
優先されます:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#f472b6', peek: false, theme: 'dark', avatar: '🎀' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## 通知

**アシスタント → Ping me** を開きます。必須のものはありません - 実際に使うチャネルを選ぶだけです。

| チャネル | 必要なもの | 備考 |
|---|---|---|
| **Telegram** | [@BotFather](https://t.me/BotFather) のボットトークン + あなたのチャット ID | 無料、即時、スマートフォンで動作 |
| **Webhook** | 任意の URL | JSON `POST`、`text`（Slack）と `content`（Discord）の両方を送信 |
| **メール** | [Resend](https://resend.com) の API キー + 検証済みの `from` | Workers は直接メールを送れません。無料枠は月 3k |

トリガーは 2 つ、どちらも任意です: **ハンドオフ時** と **モデルエラー時**。`windowMinutes`（既定 10）は、おしゃべりな
訪問者 1 人がポケベル化するのを防ぎます。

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

- ベアラーキーがない場合は、ブラウザから `{"key":"pk_…","messages":[…]}` を送ります。`Origin` の許可リストが適用されます。
- API キーは **API & plugins** で作成し、SHA-256 ハッシュとして保存され、訪問者ごと・日ごとにレート制限されます。
- エラーは JSON です: `{"error":"…"}` で 400 / 401 / 403 / 429 / 503。

### `GET /v1/site/:key` - 公開設定（認証情報は除去済み）
### `GET /v1/health` - `{"ok":true,"name":"Site-Mascot","version":"0.1.0","database":true,"ai":true}`

### ウィジェットランタイム

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');
SiteMascot.reset();
SiteMascot.config();
```

`window` 上のイベント: `sitemascot:open`、`sitemascot:close`、`sitemascot:message`、`sitemascot:reply`、
`sitemascot:error`。

---

## セキュリティモデル

- **認証情報は 1 つ。** `ADMIN_PASSWORD`（+ 任意の `ADMIN_USER`）は Worker のシークレットです。セッションは HMAC-SHA256 の
  Cookie（`HttpOnly`、`SameSite=Lax`、7 日間）で、`SESSION_SECRET` があればそれで署名されます。
- **ブルートフォース制限。** IP あたり 1 分に 8 回のログイン失敗まで（アイソレート内）。
- **オリジン許可リスト**はマスコットごと。空は「任意のオリジン」を意味し、テスト中は問題ありませんが、ローンチ前に絞ってください。
- **レート制限。** D1 上の訪問者あたり `perIpPerDay` 問。`maxInputChars` はプロンプトの詰め込みに上限を設けます。
- **キーの保存。** ウィジェットキーは設計上公開です（`pk_…`）。プラグインキーはハッシュ化されます。モデルの API キーと
  通知のシークレットはあなたの D1 の行に存在し、あらゆる公開レスポンスから除去され、ブラウザに届くことはありません。
- **プロンプトの境界。** 訪問者のテキストは切り詰められ、ユーザーターンとしてのみ渡されます。システムプロンプトは
  サーバー側で構築されます。

Worker が外部に送るもの: 質問、検索されたチャンク、設定したモデルプロバイダーへのあなたの指示、そして設定したチャネルへの
ハンドオフ文言。それだけです。分析もテレメトリもありません。

---

## コスト

| 項目 | 無料プランの現実 |
|---|---|
| Workers | 1 日 100k リクエスト |
| D1 | 無料枠のストレージ + 日次の行読み取り |
| Workers AI | 1 日 10,000 ニューロン（短い回答で数百件） |
| 静的アセット | Workers の静的アセットで配信 |
| 通知 | Telegram と webhook は無料、メールは Resend の無料枠経由 |

実用上の上限: 1 日に数十〜低数百の質問がある個人サイトや小さなお店。それを超えると Workers Paid の月額 $5 になりますが、
コードは変わりません。

---

## トラブルシューティング

| 症状 | 原因 / 対処 |
|---|---|
| `D1 binding 'DB' references database '00000000-…' which was not found [10181]` | バインディングを配線する前にデプロイしています。D1 を作成し、ID を貼り付け、`d1_databases` のコメントを外して、再デプロイしてください。 |
| コンソールに「this Worker has no database yet」と表示される | 同じ原因ですが、ビルド時ではなく実行時に検出されています - その通知はドキュメントへリンクします。 |
| `no such table: sites` | スキーマが未適用です: `npm run db:remote`。 |
| ログインが常に失敗する | `ADMIN_PASSWORD` が未設定です。シークレット（CLI）または Variables and Secrets（ダッシュボード）。 |
| `No AI binding` のピル | `ai` バインディングがコメントアウトされています - コメントを外すか、OpenAI 互換プロバイダーを使ってください。 |
| 回答が特定のページを無視する | 索引化されていません: ナレッジタブ → ドキュメント数を確認し、同じ言い回しを含む質問をしてみてください。 |
| `origin not allowed` | *Allowed origin* に正確なオリジン（複数ならカンマ区切り、末尾スラッシュなし）を入力してください。 |
| `429 Daily limit reached` | `limits.perIpPerDay` に達しています - アシスタント → Guard rails で上げてください。 |

---

## ローカル開発

```bash
cp .dev.vars.example .dev.vars   # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                 # schema into simulated D1 (wrangler.dev.jsonc)
npm run dev                      # http://127.0.0.1:8787/app
npm run smoke                    # 29 end-to-end checks against the running Worker
```

`npm run dev` は `wrangler.dev.jsonc`（ダミーのデータベース ID、モックモデル）を使うので、Cloudflare アカウントなしで
あちこちクリックして試せます。デプロイは常に `wrangler.jsonc` を読みます。

プロジェクト構成:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
docs/           GitHub Pages: landing + deployment guides
migrations/     D1 schema (0001 init, 0002 notify, 0003 providers)
scripts/        migrate, smoke
```

---

## ロードマップ

- [ ] ストリーミング回答（SSE）と、実際のトークンに合うタイピングインジケーター
- [ ] `sitemap.xml` のインポート、および変更されたページを差分表示する「再クロール」ボタン
- [ ] D1 に保存するフィードバックボタン（👍/👎）と、それを元にした「最悪の回答」ビュー
- [ ] コンソールの i18n（まず zh-CN）
- [ ] マスコットのプリセット（アバター、パレット、声）を JSON として共有できるように
- [ ] 汎用 webhook の上に載る Slack / Feishu ペイロードプリセット

PR 歓迎です - 特にトークナイザーの改善、プロバイダーアダプター、翻訳を歓迎します。

---

## コントリビュート

[CONTRIBUTING.md](CONTRIBUTING.md) と [SECURITY.md](SECURITY.md) をお読みください。この README の翻訳は `README.<lang>.md`
として隣に置かれています。英語版をコピーし、本文を翻訳し、コードブロックはそのままにしてください。

## ライセンス

MIT。使うもよし、フォークするもよし、クライアントに売るもよし - ただし著作権表示は残してください。