import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'zh';

/**
 * English key -> Chinese value. When the UI language is `zh`, `t()` looks the key
 * up here and falls back to the key itself (already English) when it misses.
 * The values below are translations, not comments - do not "translate" them again.
 *
 * 英文 key -> 中文值。界面语言是 `zh` 时 `t()` 在这里查表，查不到就退回 key 本身（英文）。
 * 下面的值就是译文，不是注释，别把它们再当注释翻一遍。
 */
const DICT: Record<string, string> = {
  /* ---------------------------------------------- shell / 外壳与导航 */
  Mascots: '客服娘',
  'AI providers': 'AI 提供商',
  Assistant: '助手设定',
  'Look & feel': '外观',
  Provider: '模型',
  Knowledge: '知识库',
  FAQ: '常见问答',
  Embed: '嵌入代码',
  'API & plugins': 'API 与插件',
  Workspace: '工作区',
  'This mascot': '当前客服娘',
  'Deployment docs ↗': '部署文档 ↗',
  'Sign out': '退出登录',
  'No AI binding': '未绑定 Workers AI',
  'Workers AI off': 'Workers AI 未启用',
  'Optional - any OpenAI-compatible provider works': '可选；任何 OpenAI 兼容的提供商都能用',
  'Toggle light / dark': '切换浅色 / 深色',
  mock: '模拟模式',
  'Loading console…': '正在加载控制台…',
  'The Worker did not answer.': 'Worker 没有响应。',
  'Check that the Worker is deployed and the domain is reachable, then retry.':
    '确认 Worker 已部署、域名可访问，然后重试。',
  Retry: '重试',
  Light: '浅色',
  Dark: '深色',
  Language: '语言',

  /* ---------------------------------------------------- login / 登录页 */
  'Site-Mascot console': 'Site-Mascot 控制台',
  'Sign in with the credentials from your Worker secrets.': '用 Worker 密钥里设置的管理员凭证登录。',
  'Sign in': '登录',
  'Signing in…': '登录中…',
  Username: '用户名',
  Password: '密码',
  'Set with': '设置命令：',

  /* ------------------------------------------ login story / 登录页文案 */
  'Your website, with a concierge who never sleeps': '给你的网站，配一位不睡觉的接待员',
  'One line of code, an AI concierge for your website': '一段代码，给你的网站轻松加入 AI 客服娘',
  'A mascot-shaped AI guide that answers from your own pages, speaks the visitor’s language, and hands the conversation to you when it matters.':
    '一位客服娘造型的 AI 向导：只用你自己的页面回答，自动说访客的语言，该转人工时就把对话交给你。',
  'Grounded in your content': '只用你的内容作答',
  'Answers come from the pages and FAQs you add - with sources.': '答案来自你添加的页面和常见问答，并带出处。',
  'Any language, automatically': '自动切换语言',
  'Replies follow whatever language the visitor writes in.': '访客用什么语言写，她就用什么语言回。',
  'Your model, your key': '你的模型，你的 Key',
  'Workers AI, Zhipu, DeepSeek, OpenAI, Groq or a local Ollama endpoint.':
    'Workers AI、智谱、DeepSeek、OpenAI、Groq，或本地 Ollama 端点都可以。',
  'Where is the pricing page?': '价格页在哪里？',
  'Right here - it is the second link in the footer →': '就在这——页脚第二个链接 →',
  'Can I talk to a person?': '能和真人聊吗？',
  'Of course - leaving a message for the owner now.': '当然——正在给站长留言。',
  'What is Site-Mascot? ↗': 'Site-Mascot 是什么？↗',
  'Could not sign in.': '登录失败。',
  'Wrong username or password.': '用户名或密码不对。',
  'Show password': '显示密码',
  'Hide password': '隐藏密码',
  Paste: '粘贴',
  'or long-press the field and choose Paste. Show the password to check it.':
    '或长按输入框选择「粘贴」；点眼睛可以显示明文核对。',
  'Clipboard is empty.': '剪贴板是空的。',
  'The browser blocked clipboard access - long-press the password field and choose Paste.':
    '浏览器拒绝了剪贴板访问——请长按密码框，选择「粘贴」。',
  'Forgot it?': '忘了密码？',
  'ADMIN_PASSWORD is a Worker secret - it is not stored in this app and cannot be recovered here. Set a new one in Cloudflare: Workers & Pages → this Worker → Settings → Variables and Secrets → ADMIN_PASSWORD → Edit.':
    'ADMIN_PASSWORD 是 Worker Secret，不存于本应用、这里也找不回。去 Cloudflare 重设一个：Workers & Pages → 这个 Worker → Settings → Variables and Secrets → ADMIN_PASSWORD → Edit。',
  'Open Cloudflare ↗': '打开 Cloudflare ↗',
  'Variables & secrets guide ↗': '变量与密钥指南 ↗',
  'Too many attempts. Wait a minute and try again.': '尝试次数过多，请等一分钟再试。',

  /* ------------------------------------------ first run / 首次运行欢迎页 */
  'Deployment succeeded': '部署成功',
  'Your website now has a concierge who never sleeps': '你的网站，现在有一位不睡觉的接待员',
  'A mascot that answers visitors from your own pages, in whatever language they write in, and hands the conversation to you when it matters. Still one Worker, still your own key.':
    '一位只用你自己页面作答的客服娘：访客说什么语言她就回什么语言，该转人工时就把对话交给你。仍然只有一个 Worker，仍然用你自己的 Key。',
  'Answers only from your content': '只用你的内容作答',
  'Pages and FAQs you add, with sources on every reply.': '你添加的页面和问答，每条回答都带出处。',
  'Speaks the visitor’s language': '会说访客的语言',
  'No translation files, no per-language setup.': '不用翻译文件，也不用按语言分别配置。',
  'Workers AI, DeepSeek, Zhipu, OpenAI, Groq or Ollama.': 'Workers AI、DeepSeek、智谱、OpenAI、Groq 或 Ollama 都行。',
  'Deploy the Worker': '部署 Worker',
  'One click, or one command. The D1 database is created and bound for you.':
    '一键，或一条命令。D1 数据库会自动创建并绑定。',
  'Set one password': '设一个密码',
  'ADMIN_PASSWORD is the only secret you type. Everything else has a default.':
    'ADMIN_PASSWORD 是你唯一要手填的密钥，其它都有默认值。',
  'Teach her your site': '教她认识你的站',
  'Paste an LLM key, add pages or FAQs, drop one script tag on your site.':
    '填一个大模型 Key，加页面或问答，然后把一行脚本贴到你的网站上。',
  'Start the 2-minute setup': '开始 2 分钟配置',
  'Skip the intro': '跳过介绍',
  'Only you can open the console. It is protected by a Worker secret you set next.':
    '控制台只有你能进，下一步设的那个 Worker 密钥就是门锁。',

  /* ---------------------------------------------- providers / 提供商 */
  'Add a provider': '添加提供商',
  'start here': '从这里开始',
  'New provider': '新提供商',
  'Edit provider': '编辑提供商',
  'one key can serve many mascots': '一个 Key 可以服务多位客服娘',
  Name: '名称',
  Kind: '类型',
  'OpenAI-compatible endpoint': 'OpenAI 兼容端点',
  'Cloudflare Workers AI binding': 'Cloudflare Workers AI 绑定',
  'Base URL': 'Base URL',
  'API key': 'API Key',
  'Stored in your D1 database.': '保存在你的 D1 数据库里。',
  'Leave empty to keep the current key.': '留空则保留当前 Key。',
  'Model id': '模型 ID',
  'e.g. glm-4-flash, deepseek-chat, @cf/zai-org/glm-4.7-flash': '例如 glm-4-flash、deepseek-chat、@cf/zai-org/glm-4.7-flash',
  Temperature: '温度',
  'Max answer tokens': '回答最大 token 数',
  'Saving…': '保存中…',
  'Save provider': '保存提供商',
  Cancel: '取消',
  Test: '测试',
  Edit: '编辑',
  'Assign to a mascot': '分配给客服娘',
  Delete: '删除',
  'Pick a provider, paste the key it gives you, save. Two fields - the URL and model id are filled in.':
    '挑一家提供商，把它给你的 Key 粘进去，保存。只要填两个字段——URL 和模型 ID 已经替你填好。',
  'Other / custom endpoint': '其它 / 自定义端点',
  'Workers AI: pick it and use a': 'Workers AI：选它并用',
  'model id - the free binding is enabled by default and needs no key.':
    '模型 ID——免费绑定默认已启用、不需要 Key。',
  'Where do I get a key?': 'Key 去哪拿？',
  'Open the provider preset above - each one links to its key page in the form.':
    '点上面的预设，表单里会给出对应平台的 Key 页面链接。',
  'No AI key connected yet': '还没有接上模型',
  'Your mascot needs one model to talk. Pick a provider on the right: the base URL and model are filled in for you, you only paste the key.':
    '客服娘需要一个模型才能说话。在右侧选一家提供商：地址和模型已经帮你填好，你只需要粘 Key。',
  'No card needed to start - Zhipu GLM-4-Flash and Groq both have free tiers.':
    '开始不需要绑卡——智谱 GLM-4-Flash 和 Groq 都有免费额度。',
  'has a free tier': '有免费额度',
  'built-in, free daily allowance, no key needed': '内置绑定，每日免费额度，无需 Key',
  'OpenAI-compatible · api-key header': 'OpenAI 兼容 · 使用 api-key 请求头',
  'Auth header': '鉴权请求头',
  'Workers AI binding is active': 'Workers AI 绑定已启用',
  'Browse the Workers AI models here:': '在这里浏览 Workers AI 模型：',
  'Optional. Header that carries the API key. Empty = Authorization: Bearer (x-api-key for Anthropic). Dots uses api-key.':
    '可选。携带 API Key 的请求头名。留空 = Authorization: Bearer（Anthropic 用 x-api-key）。dots 用 api-key。',
  'cheap, strong Chinese': '便宜、中文强',
  'widest compatibility': '兼容性最广',
  'fast and free-tier': '快，有免费额度',
  'no key, runs on your machine': '不用 Key，跑在你自己机器上',

  /* ------------------------------------------ provider dialects / 协议与能力 */
  'what the endpoint speaks': '端点说的是什么协议',
  'Optional for a local runtime - Ollama and LM Studio need no key.':
    '本地运行时可以不填——Ollama 和 LM Studio 都不需要 Key。',
  'no URL, no key - the binding is enough': '不用填地址和 Key，有绑定就够了',
  'requests go to': '请求路径：',
  Needs: '需要',
  'in wrangler.jsonc - uncomment it and redeploy.': '（在 wrangler.jsonc 里取消注释后重新部署）',
  'What can this model handle?': '这个模型能处理什么？',
  'always on - a provider that cannot write is useless here': '默认开启——写不出文字的提供商在这儿没用',
  'the model accepts screenshots or pictures': '模型能接收截图或图片',
  'Get a key here:': 'Key 在这里拿：',
  'testing…': '测试中…',
  'chat/completions compatible': 'chat/completions 兼容端点',
  'Anthropic messages': 'Anthropic messages 端点',
  'OpenAI responses': 'OpenAI responses 端点',
  'Cloudflare Workers AI': 'Cloudflare Workers AI 绑定',
  'messages endpoint': 'messages 协议',
  /* ---------------------------------------------- next steps / 下一步 */
  'What to do next': '接下来做什么',
  'three clicks from a live concierge': '三步就能让她上线',
  'Feed her knowledge': '喂她知识',
  'Crawl a URL, paste text or write FAQ pairs.': '抓一个网址、贴一段文本，或写几条常见问答。',
  'Pick her brain': '给她挑个大脑',
  'Assign an AI provider - one key can serve several mascots.': '分配一个 AI 提供商——一个 Key 可以服务好几位站娘。',
  'Put her on your site': '把她放到你的网站上',
  'Copy one line of HTML. That is the whole install.': '复制一行 HTML，安装就这么多。',
  /* ------------------------------------------------ setup / 部署自检页 */
  'Deployment check': '部署自检',
  'You are one password away from your mascot': '离你的客服娘上线，只差一个密码',
  'The Worker is live and the database is ready. Set one secret so only you can open the console - then sign in and teach your mascot.':
    'Worker 已经跑起来了，数据库也准备好了。再设一个密钥，确保只有你能进控制台——然后登录，开始教她说话。',
  Checklist: '检查清单',
  'D1 database': 'D1 数据库',
  'Connected and bound automatically': '已自动创建并绑定',
  'Not bound - run npm run deploy': '未绑定——运行 npm run deploy',
  Ready: '就绪',
  Missing: '缺失',
  'Database schema': '数据表结构',
  'Tables created automatically on first request': '首次请求时已自动建表',
  'Will be created on the next request': '下次请求会自动建表',
  Pending: '待处理',
  'Pinned to "admin" by wrangler - nothing to do': 'Wrangler 已自动固定为 "admin"，无需操作',
  Automatic: '自动',
  'Secret found - reloading the sign-in page': '已检测到密钥——正在切到登录页',
  'The only thing you need to set': '唯一需要你手动设置的项',
  'Set ADMIN_PASSWORD': '设置 ADMIN_PASSWORD',
  'Pick a strong password. You will use it to sign in.': '设一个强密码，登录控制台时用。',
  'Cloudflare dashboard': 'Cloudflare 控制台',
  'no CLI': '不用命令行',
  Open: '打开',
  'Select this Worker → Settings → Variables and Secrets': '选中这个 Worker → Settings → Variables and Secrets',
  Add: '添加',
  Secret: 'Secret',
  'paste your password': '填入你的密码',
  Save: '保存',
  'or, from a terminal': '或者，在终端里执行',
  'Wrangler CLI': 'Wrangler 命令行',
  'Then deploy once more if you have not already:': '如果还没部署过，再部署一次：',
  'Optional: SESSION_SECRET adds extra entropy to login cookies. Leave it empty and ADMIN_PASSWORD is used as the signing key.':
    '可选：SESSION_SECRET 能给登录 Cookie 增加额外熵。留空则用 ADMIN_PASSWORD 作为签名密钥。',
  'Password detected': '已检测到密码',
  'Opening the sign-in page...': '正在打开登录页…',
  'Continue to sign in': '继续去登录',
  'What happens after you sign in?': '登录之后做什么？',
  'Create your first mascot (name + website).': '创建第一位客服娘（起名 + 填网站）。',
  'Paste any LLM key in "AI providers" - Zhipu GLM, DeepSeek, OpenAI, Groq, Ollama all work.':
    '在「AI 提供商」里贴任意大模型 Key——智谱 GLM、DeepSeek、OpenAI、Groq、Ollama 都行。',
  'Drop pages or FAQs into Knowledge, then copy the one-line embed snippet.': '把页面或常见问答放进「知识库」，再复制一行嵌入代码。',
  'No AI key yet?': '还没有大模型 Key？',
  'Zhipu GLM-4-Flash is free with a key ↗': '智谱 GLM-4-Flash 有 Key 就免费 ↗',
  'Checking…': '检查中…',
  'I have set it - check again': '我已经设好了，再检查一次',
  'Check automatically every 5s': '每 5 秒自动检查',
  'Step-by-step deploy guide ↗': '分步部署指南 ↗',
  'Why a secret? It is never written to the repository or D1. Cloudflare stores it encrypted and only your Worker can read it.':
    '为什么要用 Secret？它不会写进仓库或 D1，Cloudflare 加密存储，只有你的 Worker 能读取。',
  'Could not reach the Worker': '连不上 Worker',
  Copy: '复制',

  /* --------------------------------------------- first run / 首次上手 */
  'Start here': '从这里开始',
  'Give your website a voice': '给你的网站一副好嗓子',
  "A mascot answers from your own pages, in the visitor's language, and hands the conversation to you when it should. No separate backend, no monthly bill.":
    '客服娘只用你自己网站的内容回答，自动跟随访客语言；该转人工时就转给你。不需要另建后端，也没有月费。',
  'Create her': '创建她',
  'Name her and add your website origin on the right.': '在右边给她起名字，填上你的网站域名。',
  'Give her a brain': '给她一个大脑',
  'Paste an LLM key in AI providers - Zhipu, DeepSeek, OpenAI, Groq or Ollama.': '在「AI 提供商」里贴一个大模型 Key——智谱、DeepSeek、OpenAI、Groq、Ollama 都行。',
  'Teach and embed': '喂知识、贴代码',
  'Add pages or FAQs, then paste one script tag on your site.': '加入页面或常见问答，然后往网站贴一行 script 标签。',
  'Read the 10-minute guide ↗': '看 10 分钟上手教程 ↗',
  'Works on any static site: Astro, Hugo, Next, plain HTML.': '任何静态站都能用：Astro、Hugo、Next、纯 HTML。',
  'Hi! Ask me anything about this site.': '嗨！关于这个站点，什么都可以问我。',
  'I answer from the pages you gave me.': '我只用你给我的页面内容回答。',
  'Do you ship to the EU?': '你们发货到欧盟吗？',
  'Yes - here is the shipping page →': '发的——这是运费说明页 →',

  /* ------------------------------------------ mascots / 客服娘列表页 */
  'One mascot per website. Each has its own knowledge, look and provider.':
    '一个网站一位客服娘。每位都有自己的知识库、外观和模型。',
  'No mascots yet. Create the first one on the right - ten seconds, no build step.':
    '还没有客服娘。在右边创建第一位——十秒钟，不用构建。',
  'New mascot': '新建客服娘',
  'name it, then teach it': '先起名字，再教她',
  'Who is she': '她叫什么',
  'Website origin': '网站来源',
  'Optional. Leave empty to accept any site while testing.': '可留空。测试阶段任何站点都能调用，上线前再填。',
  'Create mascot': '创建客服娘',
  'Creating…': '创建中…',
  'You can add knowledge, pick a provider and restyle her afterwards. Nothing is published until you paste the embed code.':
    '建好之后再喂知识库、挑模型、调外观。在你贴出嵌入代码之前，什么都不会公开。',
  Brain: '大脑',
  Key: '公钥',
  'no provider assigned': '还没指定模型',
  'needs a model': '还缺模型',
  "Acme's mascot": 'Acme 的客服娘',
  'any origin (tighten before launch)': '任意来源（上线前请收紧）',
  live: '运行中',
  Configure: '进入配置',
  'Copy embed': '复制代码',
  Copied: '已复制',
  Preview: '预览',

  /* --------------------------------------- providers / AI 提供商页 */
  'Where the words come from. Assign one per mascot - or share one key across several.':
    '回答从哪来。每位客服娘挑一个，也可以一个 key 服务好几位。',
  'No providers yet. Add one on the right - Workers AI needs no key at all, Zhipu’s glm-4-flash is free with a key.':
    '还没有提供商。在右边加一个——Workers AI 完全不需要 key，智谱的 glm-4-flash 有 key 就免费。',
  Saving: '保存中…',
  'mascot(s) use it and will fall back to their inline model settings.': '位客服娘正在用它，删除后会回落到各自的内联模型设置。',
  'Workers AI': 'Workers AI',
  'OpenAI-compatible': 'OpenAI 兼容',
  Base: '接口地址',
  Params: '参数',
  'binding, no URL': '（绑定，无地址）',
  'Needs `"ai": { "binding": "AI" }` in wrangler.jsonc - uncomment it and redeploy.':
    '需要在 wrangler.jsonc 里取消 `"ai": { "binding": "AI" }` 的注释再重新部署。',
  'Workers AI binding': 'Cloudflare Workers AI 绑定',
  'one key can serve many mascots.': '一个 key 可以服务多位客服娘。',
  'Needs the ai binding in wrangler.jsonc - uncomment it and redeploy.':
    '需要在 wrangler.jsonc 里取消 ai 绑定的注释再部署。',

  /* --------------------------------------------- tabs / 配置标签页 */
  'Identity': '身份',
  'what visitors see on the bubble': '访客在气泡上看到的样子',
  'Assistant name': '助手名字',
  Avatar: '头像',
  'Emoji, or a full image URL.': 'emoji，或完整的图片 URL。',
  'Panel title': '面板标题',
  'Panel subtitle': '面板副标题',
  Greeting: '欢迎语',
  'Shown when the panel is first opened.': '面板第一次打开时显示。',
  'Input placeholder': '输入框提示',
  'Clerk': '小助手',
  Behaviour: '行为规则',
  'the rules the clerk follows': '她遵守的规则',
  Tone: '语气',
  'Answer language': '回答语言',
  'Warm and human': '亲切自然',
  'Plain and factual': '平实客观',
  'Very brief': '极简',
  'Match the visitor': '跟随访客语言',
  'Always Chinese': '始终中文',
  'Always English': '始终英文',
  'Owner instructions': '站长附加指令',
  'Appended to the built-in rules. Say what to do, not what to be: e.g. “Never quote delivery times.”':
    '追加在内置规则之后。写"要做什么"，别写"要成为谁"，例如"绝不给出发货时间"。',
  'Example:\n- We only ship within the EU.\n- If someone asks about refunds, ask for their order number first.\n- Never promise a delivery date.':
    '示例：\n- 我们只发欧盟境内。\n- 有人问退款，先要订单号。\n- 绝不给出发货日期。',
  "When it can't find an answer": '查不到答案时',
  'Human hand-off': '转人工',
  'your inbox, one click away': '一键把人交给你',
  Email: '邮箱',
  'Or a link': '或链接',
  'Calendly, contact form, WhatsApp…': 'Calendly、联系表单、WhatsApp…',
  'Button label': '按钮文字',
  'Email the owner': '给站长发邮件',
  'Line before the button': '按钮前的一句话',
  'Auto-open after': '自动打开',
  'Seconds. 0 disables automatic opening.': '秒。填 0 表示不自动打开。',
  'Guard rails': '护栏',
  'cheap protection for a public endpoint': '公开接口的基本保护',
  'Questions per visitor per day': '每位访客每天提问上限',
  'Max characters per message': '单条消息字数上限',

  /* ---------------------------------------------- ping me / 通知方式 */
  'Ping me': '有事通知我',
  'forward hand-offs to your phone or inbox - no extra service':
    '把转人工的消息推到你手机或邮箱——不用再接别的服务',
  'Enable notifications': '开启通知',
  'Sends a message when the clerk hands off, or (optionally) when the model call fails.':
    '她转人工时给你发条消息；模型调用失败时也可以发。',
  'On hand-off': '转人工时',
  'Visitor asked for a human, or nothing in the knowledge base matched.': '访客要求找真人，或知识库里什么都没匹配上。',
  'On model errors': '模型报错时',
  'Upstream provider returned an error.': '上游提供商返回了错误。',
  'Telegram chat id': 'Telegram 会话 ID',
  'From @BotFather. Leave empty to skip Telegram.': '从 @BotFather 那里拿。留空就不发 Telegram。',
  'Send /start to your bot, then use @userinfobot to read your id.': '先给 bot 发 /start，再用 @userinfobot 查自己的 id。',
  'Any endpoint. Gets a JSON POST with text (Slack-friendly) and content (Discord-friendly).':
    '填任意端点。会收到一个 JSON POST：text 字段适合 Slack，content 字段适合 Discord。',
  'Cooldown': '冷却时间',
  'Minutes per conversation, so one chatty visitor is not a pager.':
    '同一个会话多少分钟内只提醒一次，免得一位话痨访客把你变成 BP 机。',
  'Email needs an HTTP sender - resend.com free tier is 3k/month.':
    '发邮件得有个 HTTP 发信服务——resend.com 免费额度每月 3000 封。',
  'From address': '发件人地址',
  'Must be verified in Resend.': '必须先在 Resend 里验证过。',
  'Send the email to': '收件邮箱',

  'Colour & theme': '配色与主题',
  'Accent colour': '主色',
  Theme: '主题',
  'Follow the visitor’s OS': '跟随访客系统',
  'Always light': '始终浅色',
  'Always dark': '始终深色',
  Launcher: '气泡',
  'the half-hidden bubble at the edge': '藏在边缘的半个身子',
  Side: '位置',
  'Bottom right': '右下角',
  'Bottom left': '左下角',
  Animation: '动效',
  'Slide up': '上滑',
  'Scale in': '缩放',
  Fade: '淡入',
  'Distance from bottom': '距底部',
  'Bubble size': '气泡大小',
  'Open / close speed': '开合速度',
  'Panel width': '面板宽度',
  'Panel corner radius': '面板圆角',
  'Edge peek': '边缘半藏',
  'Hide half the bubble until hover': '平时半藏，鼠标移上去才出来',
  'The signature move: the clerk waits half-off-screen, then slides out.':
    '招牌动作：她平时半藏在屏幕外，鼠标靠近才滑出来。',
  Feedback: '反馈',
  'Soft chime on reply': '回答时轻轻提示音',
  'Synthesised in the browser, no audio file.': '浏览器合成，不需要音频文件。',
  'Unread badge': '未读红点',
  'Red dot when an answer arrives while the panel is closed.': '面板关着时有回答就亮红点。',
  'Show “answered from” chips': '显示"答案来源"标签',
 'Small labels naming the page the answer came from.': '标注答案出自哪个页面。',

  'Sources': '来源',
  'Knowledge base': '知识库',
  'Add a page (or a whole site)': '添加页面（或整个站点）',
  'crawls same-origin links, one level deep': '抓同站链接，一层深度',
  URL: '网址',
  'The clerk strips navigation and scripts, keeps the readable text.': '会去掉导航和脚本，只保留正文。',
  'Follow same-site links': '跟同站链接',
  'Paste text': '粘贴文本',
  'Pasted text': '粘贴的文本',
  'FAQ, policies, price list - plain text or markdown': '常见问题、政策、价目表——纯文本或 markdown 都行',
  Title: '标题',
  Content: '内容',
  Remove: '移除',
  'Approved answers': '已审核答案',
  'short, exact pairs beat long documents': '简短精准的问答胜过长篇文档',
  'Save FAQ': '保存问答',
  '+ Add': '+ 添加',
  'Yes - 3 to 5 business days, tracked.': '发的，3 到 5 个工作日，带单号。',
  'Do you ship to Canada?': '发货到加拿大吗？',
  'Yes - 5 to 7 business days, tracked.': '发的，5 到 7 个工作日，带单号。',

  /* ------------------------------------------ knowledge / 知识库导入 */
  'documents': '个文档',
  'document': '个文档',
  'characters': '字符',
  'chars': '字符',
  'pages': '个页面',
  'Index up to': '最多索引',
  'Indexed {n} chunks': '已索引 {n} 个分块',
  'Indexed {n} page': '已索引 {n} 个页面',
  'Indexed {n} pages': '已索引 {n} 个页面',
  'skipped': '个已跳过',
  'Crawling…': '抓取中…',
  'Indexing…': '索引中…',
  'Index this page': '索引这个页面',
  'Index this text': '索引这段文本',
  'Shipping & returns': '配送与退换',
  'Shipping takes 3–5 business days within the EU.\nReturns accepted within 30 days, unused, with the original packaging.':
    '欧盟境内 3–5 个工作日送到。30 天内可退，需未使用并保留原包装。',

  'Which brain answers': '用哪个大脑回答',
  'shared across mascots, assigned per mascot': '跨客服娘共享，按客服娘分配',
  '— none (use this mascot’s inline model block) —': '— 不指定（用这位客服娘自己的内联模型）—',
  Model: '模型',
  'Manage providers': '管理提供商',
  'Assign provider': '指定模型',
  'Provider assigned': '已指定模型',
  'Fell back to the inline model settings': '已回落到内联模型设置',
  'Test bench': '测试台',
  'runs against the knowledge you indexed': '用你已索引的知识跑一遍',
  'Ask the mascot': '问问她',
  'Thinking…': '思考中…',
  Clear: '清空',
  'Ask something a visitor would ask. Uses whatever is saved for this mascot.': '问一句访客会问的话，用的是这位客服娘已保存的配置。',
  'What can you help me with?': '你能帮我做什么？',
  '(empty)': '（空回复）',
  'Test failed': '测试失败',
  '(binding)': '（绑定）',
  'temp': '温度',
  'max': '最大',
  'tokens': 'Token',
  'No shared provider selected. This mascot falls back to its own model fields, which you can still edit in the config JSON.':
    '没有指定共享提供商，这位客服娘会退回自己的内联模型字段（还能在配置 JSON 里改）。',
  'Providers are managed on the': '提供商统一在',
  'page.': '页面管理。',

  'Site settings': '站点设置',
  'Display name': '显示名称',
  'Allowed origin': '允许的来源',
  'Comma separated. Empty accepts any site - fine for testing, tighten it before launch.':
    '用逗号分隔。留空接受任何站点——测试方便，上线前务必收紧。',
  'Save settings': '保存设置',
  'Embed code': '嵌入代码',
  'paste before </body>': '粘到 </body> 之前',
  'Copy snippet': '复制这段',
  'Per-page overrides': '单页覆盖',
  'same Worker, different look - no rebuild': '同一个 Worker，不同长相——不用重新构建',
  'Copy customized snippet': '复制定制版',
  'window.siteMascot wins over what is saved here.': 'window.siteMascot 的优先级高于这里保存的配置。',
  'Rotate the public key? The old embed code stops working immediately.': '轮换公钥吗？旧嵌入代码会立刻失效。',
  'Key rotated - update your embed code': '公钥已轮换——记得同步更新嵌入代码',
  'Could not rotate': '轮换失败',
  'Delete “{name}” with all documents and history?': '删掉「{name}」，连同它全部文档和聊天记录一起？',
  'Danger zone': '危险操作',
  'Rotate public key': '轮换公钥',
  'Delete this website': '删除这个站点',

  Usage: '用量',
  'last 7 days, per visitor per day': '最近 7 天，按访客按天',
  'answers generated': '已生成回答',
  'questions this week': '本周提问',
  'indexed documents': '已索引文档',
  'No traffic recorded yet.': '还没有流量记录。',
  'API keys': 'API 密钥',
  'for plugins, bots and your own scripts': '给插件、bot 和你自己的脚本用',
  Create: '创建',
  Revoke: '吊销',
  'Copy it now - it is not shown again': '现在就复制，之后不再显示',
  'No keys yet. The widget does not need one - keys are only for server-side calls.':
    '还没有密钥。挂件本身不需要——密钥只用于服务端调用。',
  'Call it from anywhere': '在任何地方调用',
  'POST /v1/chat, OpenAI-shaped JSON in, plain JSON out': 'POST /v1/chat，收 OpenAI 形状的 JSON，返回纯 JSON',
  'For plugin authors': '给插件作者',
  'Key name': '密钥名称',
  'never used': '未使用过',
  'last used': '最近使用',
  'Provider test bench answers': '提供商测试台可用',
  'Plugin key': '插件 Key',
  '{n} questions': '{n} 次提问',
  'Response:': '返回：',
  '. Keys are rate-limited per visitor per day, same as the widget.': '。密钥同样按访客每日限流，和挂件一样。',
  'The widget exposes a small runtime:': '挂件暴露了一小组运行时方法：',
  'Events:': '事件：',
  'fired on': '都触发在',
  // A bare sentence period, so translated paragraphs that end after an inline
  // <code> can still close with a full-width stop. / 单独的句末句号：段落最后是
  // 内联 <code> 时，靠它把句号换成中文全角。
  '.': '。',

  /* --------------------------------------- notices / 提示、报错与空态 */
  'Almost there - this Worker has no database yet': '就差最后一步——这个 Worker 还没接数据库',
  'Read the deployment guide': '查看部署文档',
  Reload: '重新加载',
  'unsaved': '未保存',
  saved: '已保存',
  'Save changes': '保存修改',
  'Untitled site': '未命名站点',
  'Live preview': '实时预览',
  'Hover the edge of the frame - the clerk peeks out. Save to see config changes.':
    '把鼠标移到边框边缘，她会探出半个身子。保存后预览才会变。',
  'Loading…': '加载中…',
  'working…': '处理中…',
  'Signed in': '已登录',
  'Could not load mascots': '加载客服娘失败',
  'Could not load providers': '加载提供商失败',
  'Could not load this site': '加载这个站点失败',
  'Could not create the mascot': '创建客服娘失败',
  'Could not create the site': '创建站点失败',
  'Clipboard blocked by the browser': '浏览器拦截了剪贴板',
  'Save failed': '保存失败',
  'Saved': '已保存',
  'Could not delete': '删除失败',
  'Provider saved': '提供商已保存',
  'Provider deleted': '提供商已删除',
  'Key revoked': '密钥已吊销',
  'Could not revoke': '吊销失败',
  'Could not create a key': '创建密钥失败',
  'Document removed': '文档已移除',
  'Could not remove it': '移除失败',
  'Indexing failed': '索引失败',
  'Crawl failed': '抓取失败',
  'Enter a full URL, including https://': '请输入完整网址，包含 https://',
  'Nothing to index': '没有可索引的内容',
  'FAQ saved': '问答已保存',
  'Nothing indexed yet. Paste your FAQ below, or point the clerk at a page - it only answers from what is here.':
    '还没有索引任何内容。把常见问题贴在下面，或直接给她一个网址——她只从这里的内容回答。',
  'No FAQ yet. Anything here is preferred over the crawled pages when it matches - use it for prices, hours and policies.':
    '还没有问答对。命中时它的优先级高于抓取的页面——价格、营业时间、政策这类放这里最稳。',
  /* ------------------------------------------ 0.3 questions & usage / 洞察 */
  Questions: '问题',
  'Questions the mascot could not answer, or handed to you, are collected here automatically.':
    '站娘答不上或转给你的问题会自动收集到这里。',
  'Could not load questions': '加载问题失败',
  'Could not update the question': '更新问题失败',
  'All questions': '全部问题',
  'Still open': '待处理',
  Starred: '已标星',
  'Handed off': '已转人工',
  'Search questions…': '搜索问题…',
  'Visitor questions': '访客问题',
  '{n} collected': '已收集 {n} 条',
  'Nothing here yet. Unanswered and handed-off questions will show up as visitors talk to her.':
    '这里还没有内容。访客问到答不上来或需要转人工的问题时会自动出现在这里。',
  'not in knowledge base': '知识库未命中',
  'She replied': '她这样回复',
  Unstar: '取消标星',
  Star: '标星',
  Reopen: '重新打开',
  Resolve: '标为已解决',
  resolved: '已解决',
  'Could not load usage': '加载用量失败',
  'Model calls and tokens across every mascot, last 14 days.': '所有客服娘最近 14 天的模型调用与 Token。',
  'Model usage': '模型用量',
  'last 14 days, all mascots': '近 14 天，全部客服娘',
  'last 14 days for this mascot': '该客服娘近 14 天',
  'model calls': '模型调用',
  'failed calls': '失败调用',
  'avg response': '平均响应',
  'daily model calls': '每日模型调用',
  'No model calls recorded yet.': '还没有模型调用记录。',
  Calls: '调用',
  Tokens: 'Token',
  Avg: '平均',
  Failed: '失败',
  'inline model': '内联模型',
  Mascot: '客服娘',
  'open questions': '待处理问题',
  'model calls · 14d': '模型调用 · 14 天',
  'Open questions': '打开问题',
  'Open usage': '打开用量',
  /* ---------------------------------------- 0.3 visitor log / 访客记录 */
  Visitors: '访客',
  'Could not load visitors': '加载访客记录失败',
  'Could not load this conversation': '加载对话记录失败',
  'Conversation deleted': '对话记录已删除',
  'Search conversations…': '搜索对话记录…',
  'Search': '搜索',
  'Every visitor conversation on your site, newest first.': '你站点上的每一次访客对话，最新的在前。',
  'Visitor conversations': '访客对话记录',
  '{n} conversations': '{n} 次会话',
  'No conversations yet. They appear as soon as a visitor talks to the mascot on your site.':
    '还没有对话记录。访客在站点上和客服娘说话后就会出现在这里。',
  messages: '条消息',
  'handed off': '已转人工',
  'open question': '有待处理问题',
  'No messages.': '没有消息。',
  Visitor: '访客',
  'Delete conversation': '删除对话记录',
  /* ------------------------------------------ 0.3.1 provider form / 表单新版 */
  'Fetch models': '获取模型',
  'Fetching…': '获取中…',
  'Models from the endpoint': '端点返回的模型',
  'Fetched from': '请求地址',
  'Advanced settings': '高级设置',
  'Hide advanced settings': '收起高级设置',
  'Temperature, max tokens, model capabilities, routing, auth header and model list path.':
    '温度、回答最大 token 数、模型能力、路由转发、鉴权请求头与模型列表路径。',
  'Off by default - many reasoning models reject the temperature parameter.':
    '默认关闭——很多推理模型不接受 temperature 参数。',
  'Send temperature': '启用温度',
  'Route path': '路由转发',
  'Optional. Appended to the Base URL instead of the default path, e.g. /chat/completions or /v1/chat/completions.':
    '可选。替代默认路径拼在 Base URL 后面，例如 /chat/completions 或 /v1/chat/completions。',
  'Model list path': '模型列表',
  'Optional. Used by Fetch models. Empty = /v1/models, or /models when the Base URL already ends in /v1 or /v4 (Zhipu: /v4/models).':
    '可选。「获取模型」使用的路径。留空 = /v1/models；Base URL 已以 /v1、/v4 结尾时用 /models（智谱：/v4/models）。',
  'Enter a Base URL first, e.g. https://api.deepseek.com/v1':
    '请先填写 Base URL，例如 https://api.deepseek.com/v1',
  'The endpoint returned no models.': '端点没有返回任何模型。',
  'Could not fetch the model list.': '获取模型列表失败。',
  /* ------------------------------------------ 0.3.1 knowledge files / 知识库文件 */
  'Add files': '添加文件',
  'temp off': '温度关闭',
  'Drop files here, or click to pick them. Text, Markdown, CSV/TSV tables and JSON.':
    '把文件拖到这里，或点击选择。支持文本、Markdown、CSV/TSV 表格和 JSON。',
  'Indexed {n} files': '已索引 {n} 个文件',
  'Skipped unsupported files: {names}': '已跳过不支持的文件：{names}',
  '{name} is larger than 1 MB and was skipped.': '{name} 超过 1 MB，已跳过。',
  /* ------------------------------------------ 0.3.2 language / 语言 */
  'Dialog language': '对话框语言',
  'Simplified Chinese (default)': '简体中文（默认）',
  'English': 'English',
  'The whole dialog and the mascot’s answers use this language. Default: Simplified Chinese.':
    '整个对话框和客服娘的回答都使用这个语言。默认：简体中文。',
  /* ------------------------------------------ 0.3.3 RAG embeddings / 向量检索 */
  'Semantic search (RAG)': '语义检索（RAG）',
  'Vector model': '向量模型',
  'Embedded chunks': '已向量化知识块',
  'Generate embeddings': '生成向量',
  'Rebuilding vectors…': '正在生成向量…',
  'Vectors are generated automatically when a document is added. Use this to embed documents that were added before.':
    '添加文档时会自动生成向量；这里可以给之前添加的文档补生成。',
  'Embeddings are unavailable: Workers AI is not bound in this environment.':
    '向量检索不可用：当前环境没有绑定 Workers AI。',
  'Embedded {n} chunks': '已为 {n} 个知识块生成向量',
  'Could not build embeddings': '生成向量失败',
  /* ------------------------------------------ 0.3.4 embedding backends / 向量嵌入后端 */
  'Embedding model': '向量模型',
  'Workers AI (free) or your own OpenAI-compatible embeddings endpoint.':
    'Workers AI（免费）或自己的 OpenAI 兼容嵌入接口。',
  'Workers AI (free)': 'Workers AI（免费）',
  'Custom (OpenAI-compatible)': '自定义（OpenAI 兼容）',
  'Off - keyword search only': '关闭——只用关键词检索',
  'Built-in embedding models on Workers AI.': 'Workers AI 内置的嵌入模型。',
  'The embedding model id your endpoint expects, e.g. text-embedding-3-small.':
    '你的接口要求的嵌入模型 ID，例如 text-embedding-3-small。',
  'A Base URL such as https://api.openai.com/v1': '例如 https://api.openai.com/v1',
  'Optional. Header that carries the API key. Empty = Authorization: Bearer.':
    '可选。携带 API Key 的请求头名。留空 = Authorization: Bearer。',
  'Embeddings path': '嵌入接口路径',
  'Optional. Empty = /v1/embeddings, or /embeddings when the Base URL ends in /v1 or /v4.':
    '可选。留空 = /v1/embeddings；Base URL 以 /v1、/v4 结尾时用 /embeddings。',
  'Embeddings are unavailable: Workers AI is not bound or the console is in demo mode, or the custom endpoint has no Base URL.':
    '向量嵌入不可用：当前环境没有可用的 Workers AI（或处于模拟模式），或自定义嵌入接口没有填写 Base URL。',
  'Vectors are generated automatically when a document is added. Use Generate embeddings for older documents.':
    '添加文档时会自动生成向量；之前添加的文档可以点「生成向量」补上。',
  'Save embedding settings': '保存向量设置',
  'Embedding settings saved': '向量设置已保存',
  'Test embedding model': '测试向量模型',
  'Testing…': '测试中…',
  'Embedding model ok': '向量模型正常',
  dims: '维',
  'The embedding model did not answer.': '向量模型没有返回结果，请检查模型 ID、地址和 Key。',
  'Try the retrieval': '试一下检索',
  'See which chunks hybrid search (BM25 + vectors) finds for a question.':
    '看看混合检索（BM25 + 向量）对一个问题会命中哪些知识块。',
  'Searching…': '检索中…',
  score: '分数',
  cosine: '余弦',
  'No matching chunks found.': '没有命中任何知识块。',
  'Search failed': '检索失败',
  'The endpoint has no model list at that path - type the model id from its docs instead.':
    '该端点这个路径没有模型列表，请直接填写官方文档里的模型 ID。',
};

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (s: string) => string;
}

const I18nContext = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (s) => s });

function initialLang(): Lang {
  // Saved choice wins; otherwise follow the browser's language, defaulting to English.
  // 有存过的选择就用它；否则跟浏览器语言，非中文一律当英文。
  const saved = localStorage.getItem('sm-lang');
  if (saved === 'zh' || saved === 'en') return saved as Lang;
  return (navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function I18nProvider(props: { children: ReactNode }) {
  // `lang` also drives <html lang>, which keeps screen readers and the browser's
  // own dictionaries in sync with what is on screen.
  // `lang` 同时会写到 <html lang> 上，这样读屏软件和浏览器自带词典跟界面语言一致。
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    localStorage.setItem('sm-lang', lang);
  }, [lang]);

  const setLang = useCallback((l: Lang) => setLangState(l), []);
  const t = useCallback((s: string) => (lang === 'zh' ? (DICT[s] ?? s) : s), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{props.children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}