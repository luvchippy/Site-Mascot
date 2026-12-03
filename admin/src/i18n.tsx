import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'zh';

const DICT: Record<string, string> = {
  /* ---------------------------------------------------------------- shell */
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
  'Loading console…': '正在加载控制台…',
  Light: '浅色',
  Dark: '深色',
  Language: '语言',

  /* ---------------------------------------------------------------- login */
  'Site-Mascot console': 'Site-Mascot 控制台',
  'Sign in with the credentials from your Worker secrets.': '用 Worker 密钥里设置的管理员凭证登录。',
  'Sign in': '登录',
  'Signing in…': '登录中…',
  Username: '用户名',
  Password: '密码',
  'Set with': '设置命令：',

  /* -------------------------------------------------------------- mascots */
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
  'any origin (tighten before launch)': '任意来源（上线前请收紧）',
  live: '运行中',
  Configure: '进入配置',
  'Copy embed': '复制代码',
  Copied: '已复制',
  Preview: '预览',

  /* ------------------------------------------------------------- providers */
  'Where the words come from. Assign one per mascot - or share one key across several.':
    '回答从哪来。每位客服娘挑一个，也可以一个 key 服务好几位。',
  'No providers yet. Add one on the right - Workers AI needs no key at all, Zhipu’s glm-4-flash is free with a key.':
    '还没有提供商。在右边加一个——Workers AI 完全不需要 key，智谱的 glm-4-flash 有 key 就免费。',
  'Add a provider': '添加提供商',
  'New provider': '新建提供商',
  'Edit provider': '编辑提供商',
  'one key can serve many mascots': '一个 key 可以服务多位客服娘',
  'Assign to a mascot': '去分配给客服娘',
  'Save provider': '保存提供商',
  Saving: '保存中…',
  'Saving…': '保存中…',
  Cancel: '取消',
  Test: '测试',
  Edit: '编辑',
  Delete: '删除',
  'mascot(s) use it and will fall back to their inline model settings.': '位客服娘正在用它，删除后会回落到各自的内联模型设置。',
  'Workers AI': 'Workers AI',
  'OpenAI-compatible': 'OpenAI 兼容',
  Base: '接口地址',
  Params: '参数',
  'binding, no URL': '（绑定，无地址）',
  'Needs `"ai": { "binding": "AI" }` in wrangler.jsonc - uncomment it and redeploy.':
    '需要在 wrangler.jsonc 里取消 `"ai": { "binding": "AI" }` 的注释再重新部署。',
  'start here': '从这里开始',
  'Workers AI binding': 'Cloudflare Workers AI 绑定',
  'OpenAI-compatible endpoint': 'OpenAI 兼容端点',
  'one key can serve many mascots.': '一个 key 可以服务多位客服娘。',
  'Leave empty to keep the current key.': '留空表示保持当前 key 不变。',
  'Stored in your D1 database.': '保存在你自己的 D1 数据库里。',
  'Needs the ai binding in wrangler.jsonc - uncomment it and redeploy.':
    '需要在 wrangler.jsonc 里取消 ai 绑定的注释再部署。',

  /* ------------------------------------------------------------------ tabs */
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
  "When it can't find an answer": '查不到答案时',
  'Human hand-off': '转人工',
  'your inbox, one click away': '一键把人交给你',
  Email: '邮箱',
  'Or a link': '或链接',
  'Calendly, contact form, WhatsApp…': 'Calendly、联系表单、WhatsApp…',
  'Button label': '按钮文字',
  'Line before the button': '按钮前的一句话',
  'Auto-open after': '自动打开',
  'Seconds. 0 disables automatic opening.': '秒。填 0 表示不自动打开。',
  'Guard rails': '护栏',
  'cheap protection for a public endpoint': '公开接口的基本保护',
  'Questions per visitor per day': '每位访客每天提问上限',
  'Max characters per message': '单条消息字数上限',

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
  'FAQ, policies, price list - plain text or markdown': '常见问题、政策、价目表——纯文本或 markdown 都行',
  Title: '标题',
  Content: '内容',
  Remove: '移除',
  'Approved answers': '已审核答案',
  'short, exact pairs beat long documents': '简短精准的问答胜过长篇文档',
  'Save FAQ': '保存问答',
  'Do you ship to Canada?': '发货到加拿大吗？',
  'Yes - 5 to 7 business days, tracked.': '发的，5 到 7 个工作日，带单号。',

  'Which brain answers': '用哪个大脑回答',
  'shared across mascots, assigned per mascot': '跨客服娘共享，按客服娘分配',
  '— none (use this mascot’s inline model block) —': '— 不指定（用这位客服娘自己的内联模型）—',
  Kind: '类型',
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
  'Provider test bench answers': '提供商测试台可用',

  /* --------------------------------------------------------------- notices */
  'Almost there - this Worker has no database yet': '就差最后一步——这个 Worker 还没接数据库',
  'Read the deployment guide': '查看部署文档',
  Reload: '重新加载',
  'unsaved': '未保存',
  saved: '已保存',
  'Save changes': '保存修改',
  'Live preview': '实时预览',
  'Hover the edge of the frame - the clerk peeks out. Save to see config changes.':
    '把鼠标移到边框边缘，她会探出半个身子。保存后预览才会变。',
  'Loading…': '加载中…',
  'working…': '处理中…',
  'Signed in': '已登录',
  'Could not load mascots': '加载客服娘失败',
  'Could not load providers': '加载提供商失败',
  'Could not create the mascot': '创建客服娘失败',
  'Could not create the site': '创建站点失败',
  'Clipboard blocked by the browser': '浏览器拦截了剪贴板',
  'Save failed': '保存失败',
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
};

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (s: string) => string;
}

const I18nContext = createContext<Ctx>({ lang: 'en', setLang: () => {}, t: (s) => s });

function initialLang(): Lang {
  const saved = localStorage.getItem('sm-lang');
  if (saved === 'zh' || saved === 'en') return saved as Lang;
  return (navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export function I18nProvider(props: { children: ReactNode }) {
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