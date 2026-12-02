<div align="center">
  <img src="docs/banner.svg" alt="Site-Mascot - あなたのウェブサイトのための AI 受付" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/luvchippy/Site-Mascot/stargazers"><img alt="スター数" src="https://img.shields.io/github/stars/luvchippy/Site-Mascot?style=flat-square&color=111" /></a>
  <img alt="ライセンス" src="https://img.shields.io/badge/license-MIT-111?style=flat-square" />
  <img alt="ランタイム" src="https://img.shields.io/badge/runtime-Cloudflare%20Workers-f38020?style=flat-square" />
  <img alt="ランタイム依存" src="https://img.shields.io/badge/runtime%20deps-1-111?style=flat-square" />
  <img alt="ビルド" src="https://img.shields.io/badge/build-vite%20%2B%20wrangler-111?style=flat-square" />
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
  <b>他の言語で読む:</b><br />
  <a href="README.zh-CN.md"><img alt="阅读简体中文说明" src="https://img.shields.io/badge/📖_阅读简体中文说明-dc2626?style=for-the-badge" height="30" /></a>
  <a href="README.ja.md"><img alt="日本語で読む" src="https://img.shields.io/badge/📖_日本語で読む-111?style=for-the-badge" height="30" /></a>
</p>

**訪問者は FAQ を読みません。質問してくるのです。** Site-Mascot は、サイトの端に半分隠れるように置かれる小さな AI
受付で、指定したページから*だけ*回答し、訪問者が人を必要としたときにあなたへ通知します。

Cloudflare Worker が 1 つ。D1 データベースが 1 つ。ベクトルストアもキューも cron もなし、月額請求もなし。

```
your site  ──<script src="/e/pk_….js">──►  Worker  ──►  D1 (pages, FAQ, settings)
                                            │
                                            ├──► BM25 retrieval (JS, in-Worker)
                                            ├──► Workers AI  or  any OpenAI-compatible model
                                            └──► Telegram / webhook / email on hand-off
```

---

## なぜこれを作ったのか

「AI サポート」製品はどれも、あなたのナレッジベースを自社サーバーに、自社ウィジェットの裏に、自社のデザイン
判断とともに置かせるために月 $19〜99 を求めます。個人サイトやスタジオのページ、小さなショップを運営している
なら、必要なのは 3 つだけです。*自分の*ページから答えること、*自分の*サイトに見えること、そしてアクセスが
少ないうちはコストがかからないこと。

Site-Mascot はまさにそれで、約 4k 行、半日あれば読み切れる量です。

| | Site-Mascot | ホステッド型チャットボット |
|---|---|---|
| 月額コスト | **無料枠なら $0** | $19 – $99 |
| ナレッジの保存場所 | **あなたの D1 データベース** | ベンダーのクラウド |
| ウィジェットの見た目 | 設定 + ページ単位の上書き | たいてい固定 |
| 引き継ぎ通知 | **Telegram / webhook / メール、すべて自分たちのもの** | ベンダーの連携リスト |
| プラグインの接点 | **オープンな HTTP API + window イベント** | ベンダー SDK |
| 全行読めるか | **はい、MIT** | いいえ |

---

## スクリーンショット

| コンソール - アシスタントとライブプレビュー | ウィジェット（開いた状態） |
|---|---|
| ![コンソール](docs/console-assistant.png) | ![ウィジェット](docs/widget-open.png) |

| ナレッジ | 見た目 |
|---|---|
| ![ナレッジ](docs/console-knowledge.png) | ![見た目](docs/console-look.png) |

---

## できること

- **自分のページから作るナレッジ。** URL をクロール（同一サイトのリンク 1 階層まで）するか、テキストを貼り
  付けるか、FAQ のペアを書きます。すべて D1 にチャンク化して保存され、BM25 でランキングされます。埋め込みも
  ベクトル DB も、クエリごとの課金もありません。
- **中国語と英語が混在するトークナイザ。** CJK の連続部分は unigram + bigram として、ラテン語は単語単位で
  インデックスします。中国語の質問は、形態素解析ライブラリを足さなくても中国語ページを検索できます。
- **半隠れのランチャー。** バブルは画面から半分はみ出した状態で待機し、ホバーでスライドして出てきます。位置、
  サイズ、オフセット、アクセントカラー、アバター、アニメーション、パネル幅、角丸、サウンド、未読バッジ、
  「answered from」チップ、すべて設定で変更でき、リビルドは不要です。
- **OS ではなくページを読む自動テーマ。** `auto` では、ウィジェットがページ背景の明るさをサンプリングするので、
  白いサイトに暗いパネルが載る（あるいはその逆）ことはありません。
- **本物のコンソール**が `/app` に。Worker のシークレットで守られたパスワード、HMAC 署名付き Cookie、
  ブルートフォース対策。プロンプト、トーン、言語、引き継ぎ先メール、モデルキー、レート制限、iframe の
  ライブプレビュー、埋め込みスニペット。
- **実感できる引き継ぎ。** 返金・法務・「人と話したい」という質問はモデルを通さず、あなたの連絡先を表示します。
  さらに Telegram、webhook、メールでスマホに通知できるので、見込み客がタブの中で消えることはありません。
- **プラグイン。** ベアラキー付きの `POST /v1/chat`、そして `window` 上の `SiteMascot.open/ask/close` と
  `Site-Mascot:*` イベント。

---

## クイックスタート

必要なのは Node 20 以上、Cloudflare アカウント、そして約 5 分です。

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

次に:

1. `https://site-mascot.<your-subdomain>.workers.dev/app` を開いてサインインします（`admin` + いま設定したパスワード）。
2. **Websites → New website** - 名前を付け、*Allowed origin* に自分のドメインを入れます。
3. **Knowledge** - FAQ を貼り付けるか、`https://yoursite.com/faq` を入れて 10 ページまでクロールさせます。
4. **Embed** - 1 行のスニペットをコピーして、サイトの `</body>` の直前に置きます。

```html
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxxxxxx.js" async></script>
```

### CLI ではなく Cloudflare の Git ビルドでデプロイする

Workers Builds はリポジトリをクローンするので、**`database_id` はコミットしておく必要があります**。デプロイ時に
渡すのでは間に合いません:

1. ローカルで一度 `npm run setup` を実行します - `wrangler.jsonc` が実際の id で書き換わります。そのファイルを
   コミットします。
2. ダッシュボードで **Workers → your worker → Settings → Variables and Secrets** を開き、`ADMIN_PASSWORD`
   （暗号化）と、名前を変えたい場合は `ADMIN_USER` を追加します。`wrangler secret put` で入れたシークレットは、
   まっさらなビルド環境には存在しません。
3. push します。ビルドがまだ `D1 binding 'DB' references database … which was not found [code: 10181]` と
   言うなら、`wrangler.jsonc` にプレースホルダの `00000000-…` が残っています。

### カスタムドメイン（任意、推奨）

Workers → your worker → **Settings → Domains & Routes → Add custom domain** で、たとえば
`clerk.yoursite.com` を追加し、そこから埋め込みます。

### モデルの選択

| プロバイダ | コンソールに入れるもの | 備考 |
|---|---|---|
| **Workers AI**（デフォルト） | モデル ID、例: `@cf/qwen/qwen2.5-7b-instruct` | `wrangler.jsonc` にある `AI` バインディングを使います。1 日あたりの無料ニューロン枠あり |
| **OpenAI 互換** | ベース URL + キー + モデル | Zhipu `https://open.bigmodel.cn/api/paas/v4`（`glm-4-flash` は無料）、DeepSeek、Groq、OpenRouter、ローカルの Ollama |

`AI` バインディングが不要なら、`wrangler.jsonc` から削除して OpenAI 互換のエンドポイントを使ってください。

---

## 質問が回答されるまで

1. ウィジェットが直近 12 ターンを、サイトの公開キーとともに `/v1/chat` へ POST します。
2. Worker は `Origin` をサイトの許可リストと照合し、次に訪問者を D1 の 1 日あたりの上限と突き合わせます。
3. 検索: クエリのトークンを SQL の `LIKE` で照合し（安価な粗いフィルタ）、JS の BM25 で再ランキングします。
   上位 6 チャンクを 6 kB のコンテキスト予算に詰めます。
4. プロンプトは、組み込みルール → あなたの指示 → 人間の連絡先 → FAQ ペア → ソーステキストの順に組み立てます。
5. モデルが回答します。検索結果が空だった場合、回答はフォールバックの一文に固定され、ウィジェットは引き継ぎ
   カードを表示します。
6. 両方のメッセージが D1（`messages`）に保存され、回答は `sources[]` と `handoff` フラグ付きで返ります。
7. `handoff` が true の場合（またはモデル呼び出しが失敗した場合）、通知のファンアウトが走ります。Telegram、
   webhook、メール。いずれも任意で、いずれも会話ごとに重複排除されます。

グラウンディングのルールはプロンプトの中の提案ではなく、構造そのものです。コンテキストが空なら「わかりません」
であり、推測にはなりません。

---

## 設定

すべてはサイトごとに 1 つの JSON カラムに収まっていて、コンソールで編集します。デフォルトは
[`src/env.ts`](src/env.ts) にあります。

| グループ | キー |
|---|---|
| `brand` | `name`、`avatar`（絵文字または画像 URL）、`accent`、`theme`（`auto` / `light` / `dark`） |
| `launcher` | `side`、`bottom`、`size`、`peek`、`animation`（`slide` / `scale` / `fade`）、`speed` |
| `panel` | `width`、`radius`、`title`、`subtitle`、`greeting`、`placeholder`、`sound`、`notify`、`sources`、`autoOpen`、`autoOpenDelay` |
| `prompt` | `system`（オーナーの指示）、`tone`、`language`、`fallback`、`handoff` |
| `contact` | `email`、`url`、`label` |
| `model` | `provider`、`baseUrl`、`apiKey`、`model`、`temperature`、`maxTokens` |
| `notify` | `enabled`、`onHandoff`、`onError`、`webhook`、`telegramToken`、`telegramChat`、`emailTo`、`emailFrom`、`resendKey`、`windowMinutes` |
| `limits` | `perIpPerDay`、`maxInputChars` |

### ページ単位の上書き

1 つの Worker で複数の見た目を配信できます。スクリプトより前に `window.siteMascot` に設定した値は、保存済みの
設定より優先されます:

```html
<script>
  window.siteMascot = { side: 'left', accent: '#0ea5e9', peek: false, theme: 'dark', avatar: '🤖' };
</script>
<script src="https://site-mascot.you.workers.dev/e/pk_xxxxxxxx.js" async></script>
```

---

## 通知

**Assistant → Ping me** を開きます。必須のものはありません。実際に使うチャネルだけ選んでください。

| チャネル | 必要なもの | 備考 |
|---|---|---|
| **Telegram** | [@BotFather](https://t.me/BotFather) のボットトークン + 自分の chat id | 無料で即時、スマホでも動きます。ひとりで運用するなら最も確実な選択肢です |
| **Webhook** | 任意の URL | JSON の `POST`。`text`（Slack 向け）と `content`（Discord 向け）の両方に加え、`question`、`answer`、`session`、`origin`、`reason` を送ります |
| **メール** | [Resend](https://resend.com) の API キー + 検証済みの `from` アドレス | Workers は直接メールを送れません。Resend の無料枠は月 3k 通です |

トリガーは 2 つ、どちらも任意です。**引き継ぎ時**（訪問者が人を求めた、または何もマッチしなかった）と
**モデルエラー時**。`windowMinutes`（デフォルト 10）により、おしゃべりな訪問者がポケベルのようになるのを
防ぎます。1 つの会話につき 1 ウィンドウに 1 通です。

ペイロードの例:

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

- ベアラキーを使わない場合は、ブラウザから `{"key":"pk_…","messages":[…]}` を送ってください。`Origin` の
  許可リストが適用されます。
- API キーは **API & plugins** で作成し、SHA-256 ハッシュとして保存され、訪問者ごと・1 日ごとにレート制限
  されます。
- エラーは JSON です: `{"error":"…"}` と 400 / 401 / 403 / 429 / 502。

### `GET /v1/site/:key` - 公開設定（認証情報は除去）
### `GET /v1/health` - `{"ok":true,"name": "site-mascot","version":"0.1.0"}`

### ウィジェットのランタイム

```js
SiteMascot.open(); SiteMascot.close(); SiteMascot.toggle();
SiteMascot.ask('What are your hours?');   // opens + sends
SiteMascot.reset();                       // clears the transcript
SiteMascot.config();                      // the resolved config
```

`window` 上のイベント: `Site-Mascot:open`、`Site-Mascot:close`、`Site-Mascot:message`、`Site-Mascot:reply`、`Site-Mascot:error`。

---

## セキュリティモデル

- **認証情報は 1 つだけ。** `ADMIN_PASSWORD`（および任意の `ADMIN_USER`、デフォルトは `admin`）を
  `wrangler secret put` かダッシュボードで設定します。セッションは HMAC-SHA256 の Cookie（`HttpOnly`、
  `SameSite=Lax`、7 日間）で、`SESSION_SECRET` があればそれで署名されます。
- **ブルートフォース制限。** IP あたり 1 分に 8 回のログイン失敗まで、isolate 内で処理します。
- **サイトごとの Origin 許可リスト。** 空なら「すべての origin」で、テスト中は問題ありませんが、公開前に
  絞ってください。
- **レート制限。** `perIpPerDay` は訪問者ごとの質問数で、D1 で数えます。`maxInputChars` はプロンプト詰め込み
  の上限です。
- **キーの保存。** ウィジェットキーは設計上公開です（`pk_…`）。プラグインキーはハッシュで保存されます。
  モデルの API キーと通知のシークレットはあなたの D1 の行にあり、公開レスポンスからは必ず除去され、
  ブラウザに届くことはありません。
- **プロンプトの表面。** 訪問者のテキストは切り詰められ、ユーザーターンとしてのみ渡されます。システム
  プロンプトはサーバー側で組み立てられ、ブラウザにそのまま返されることはありません。

Worker が外部に送るもの: 質問、取得したチャンク、あなたの指示が、設定したモデルプロバイダに送られます。
引き継ぎのテキストは、設定したチャネルに送られます。それ以外は何も送りません。アナリティクスもテレメトリも
ありません。

---

## コスト

| 部分 | 無料プランの実際 |
|---|---|
| Workers | 1 日 100k リクエスト |
| D1 | 無料枠のストレージ + 1 日の行読み取り。数千チャンクと 1 日数百件の Q&A なら余裕で収まります |
| Workers AI | 1 日 10,000 ニューロン - 短い回答なら数百件。モデルごとのレートはダッシュボードで確認してください |
| ブラウザ向けアセット | Workers の静的アセットから配信。追加サービスは不要 |
| 通知 | Telegram と webhook は無料。メールは Resend の無料枠で |

無料枠での実用上の上限は、1 日数十〜数百件の質問がある個人サイトや小さなショップです。それを超える場合は
Workers Paid で月 $5、コードは変わりません。

---

## トラブルシューティング

| 症状 | 原因 / 対処 |
|---|---|
| `D1 binding 'DB' references database … which was not found [code: 10181]` | `wrangler.jsonc` に 0 だけのプレースホルダが残っています。`npm run setup` を実行し、ファイルをコミットして、再デプロイしてください（上の Git ビルドの節を参照）。 |
| コンソールが *Could not load sites* / `no such table` を出す | スキーマ未適用です: `npm run db:remote`。 |
| ログインが必ず失敗する | `ADMIN_PASSWORD` が未設定です。`wrangler secret put ADMIN_PASSWORD` を実行するか、Git ビルドならダッシュボードで追加してください。 |
| `No AI binding` のピルが出て、回答が 500 | `ai` バインディングがないか、アカウントで Workers AI が使えません。`"ai": { "binding": "AI" }` を追加するか、OpenAI 互換モデルに切り替えてください。 |
| ウィジェットが `origin not allowed` と答える | **Allowed origin** に、サイトの origin を正確に（カンマ区切り、末尾スラッシュなしで）入れてください。 |
| `429 Daily limit reached` | `limits.perIpPerDay` に達しています（または共有 IP の背後にいます）。**Assistant → Guard rails** で上げてください。 |
| 回答が新しいページを無視する | インデックスはサイト単位です。**Knowledge** でドキュメント数を確認し、そのページと同じ語を含む質問をしてみてください。 |

---

## ローカル開発

```bash
cp .dev.vars.example .dev.vars     # ADMIN_PASSWORD=dev, SITEMASCOT_MOCK=1
npm run db:local                   # schema in local D1
npm run dev                        # http://127.0.0.1:8787
npm run smoke                      # 19 end-to-end checks against the running Worker
```

`SITEMASCOT_MOCK=1` はモデルを、取得したコンテキストを引用するローカルのエコーに差し替えます。API キーも
ネットワークもなしで、コンソールとウィジェットを開発できます。`npm run build` が必要なのは `deploy` の前だけ
です。Vite がコンソールを `public/app` に出力し、Wrangler がそれを静的アセットとしてアップロードします。

プロジェクト構成:

```
src/            Worker: routes (admin, public, embed), auth, D1 access, BM25 retrieval, providers, notify
admin/          React console (Vite) → built into public/app
public/         landing page, embed.js widget, favicon
migrations/     D1 schema
scripts/        setup, migrate, smoke
```

---

## ロードマップ

- [ ] ストリーミング回答（SSE）と、実際のトークンに同期するタイピングインジケータ
- [ ] `sitemap.xml` の取り込みと、変更されたページを差分検出する「再クロール」ボタン
- [ ] 👍/👎 のフィードバックを D1 に保存し、「ワースト回答」ビューに反映
- [ ] コンソールの i18n（まず zh-CN）
- [ ] 汎用 webhook の上に載せる Slack / Feishu のペイロードプリセット
- [ ] ウィジェットプリセットの追加と、見た目を共有できるよう文書化したテーマ JSON

PR 歓迎です。特にトークナイザの改善、プロバイダアダプタ、翻訳は助かります。

---

## コントリビュート

[CONTRIBUTING.md](CONTRIBUTING.md) と [SECURITY.md](SECURITY.md) を読んでください。コンソールの翻訳は
`README.<lang>.md` として管理しています。英語版をコピーし、本文を翻訳し、コードブロックはそのまま残します。

## ライセンス

MIT。使うもよし、フォークするもよし、クライアントに売るもよし。ただし著作権表示は残してください。