export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  AI?: Ai;
  ADMIN_USER?: string;
  ADMIN_PASSWORD?: string;
  SESSION_SECRET?: string;
  SITEMASCOT_MOCK?: string;
}

export interface SiteConfig {
  // Field docs are bilingual, in the form `// english / 中文`.
  // 字段说明统一中英双语，格式为 `// english / 中文`。
  brand: {
    name: string;
    avatar: string; // emoji or image URL / emoji 或图片 URL
    accent: string; // hex / 十六进制色值
    theme: 'auto' | 'light' | 'dark';
  };
  launcher: {
    side: 'right' | 'left';
    bottom: number; // px from bottom / 距底部像素
    size: number; // px / 像素
    peek: boolean; // half hidden at the edge until hover / 平时半藏在边缘，悬停才出来
    animation: 'slide' | 'fade' | 'scale';
    speed: number; // ms / 毫秒
  };
  panel: {
    width: number;
    radius: number;
    title: string;
    subtitle: string;
    greeting: string;
    placeholder: string;
    sound: boolean; // soft chime when the clerk replies / 她回答时来一声轻提示音
    notify: boolean; // unread badge on the launcher / 气泡上的未读红点
    sources: boolean; // show "read from" chips / 显示「答案来源」标签
    autoOpen: boolean; // open once after N seconds / N 秒后自动打开一次
    autoOpenDelay: number;
  };
  prompt: {
    system: string; // extra instructions appended to the built-in rules / 追加在内置规则之后的补充指令
    tone: 'warm' | 'neutral' | 'concise';
    language: 'auto' | 'zh' | 'en';
    fallback: string; // answer when nothing is found / 查不到时用的兜底回答
    handoff: string; // line shown before the contact button / 联系按钮前的那句话
  };
  contact: {
    email: string;
    url: string;
    label: string;
  };
  model: {
    /**
     * Which wire format the endpoint speaks:
     *  - openai    : POST {base}/chat/completions  (Zhipu, DeepSeek, Groq, Ollama…)
     *  - anthropic : POST {base}/messages          (Claude and Claude-compatible)
     *  - responses : POST {base}/responses         (OpenAI Responses API)
     *  - workers-ai: the AI binding from wrangler.jsonc
     *  - demo      : offline stand-in for SITEMASCOT_MOCK=1
     *
     * 端点说哪种协议：
     *  - openai    ：POST {base}/chat/completions（智谱、DeepSeek、Groq、Ollama……）
     *  - anthropic ：POST {base}/messages（Claude 及兼容实现）
     *  - responses ：POST {base}/responses（OpenAI Responses API）
     *  - workers-ai：wrangler.jsonc 里的 AI 绑定
     *  - demo      ：SITEMASCOT_MOCK=1 时的离线替身
     */
    provider: 'workers-ai' | 'openai' | 'anthropic' | 'responses' | 'demo';
    baseUrl: string; // endpoint root, without the trailing path / 端点根地址，不带具体路径
    apiKey: string; // stored server-side, never sent to browsers / 只存服务端，绝不下发浏览器
    model: string;
    /** Temperature is only sent when this is true; some models reject it. / 仅在为 true 时发送温度；部分模型不支持。 */
    temperature: number;
    temperatureEnabled?: boolean;
    maxTokens: number;
    /** Override of the chat path, e.g. /v1/chat/completions ('' = default). / 自定义对话路径（空=默认）。 */
    routePath?: string;
    /** Path for the model list, e.g. /v4/models ('' = /v1/models). / 模型列表路径（空=/v1/models）。 */
    modelsPath?: string;
    /** Declared capabilities of the resolved provider ("text", "image"). */
    /** 解析出的提供商声明的能力（"text"、"image"）。 */
    caps?: string[];
  };
  notify: {
    enabled: boolean; // master switch / 总开关
    onHandoff: boolean; // ping me when a visitor asks for a human or nothing was found / 访客要真人、或知识库没命中时提醒我
    onError: boolean; // ping me when the model call fails / 模型调用失败时提醒我
    webhook: string; // any URL, gets a JSON POST (Slack/Discord/Feishu/n8n) / 任意 URL，会收到 JSON POST（Slack/Discord/飞书/n8n）
    telegramToken: string; // bot token from @BotFather / @BotFather 给的 bot token
    telegramChat: string; // chat id / 会话 id
    emailTo: string;
    emailFrom: string; // must be verified in Resend / 必须在 Resend 里验证过的发件地址
    resendKey: string; // https://resend.com API key / Resend 的 API key
    windowMinutes: number; // per-conversation cooldown / 同一会话的提醒冷却时间
  };
  limits: {
    perIpPerDay: number;
    maxInputChars: number;
  };
}

export const DEFAULT_CONFIG: SiteConfig = {
  brand: {
    name: 'Clerk',
    avatar: '🛎️',
    accent: '#4f46e5',
    theme: 'auto',
  },
  launcher: {
    side: 'right',
    bottom: 24,
    size: 56,
    peek: true,
    animation: 'slide',
    speed: 260,
  },
  panel: {
    width: 372,
    radius: 18,
    title: 'Ask us anything',
    subtitle: 'Answers come from this site’s own pages.',
    greeting: 'Hi! Ask me anything about this site - I answer from the pages and docs here.',
    placeholder: 'Type your question…',
    sound: true,
    notify: true,
    sources: true,
    autoOpen: false,
    autoOpenDelay: 6,
  },
  prompt: {
    system: '',
    tone: 'warm',
    language: 'auto',
    fallback:
      'I could not find that in the pages I know about. Leave a message for the owner and they will get back to you.',
    handoff: 'Want a human reply?',
  },
  contact: {
    email: '',
    url: '',
    label: 'Email the owner',
  },
  model: {
    provider: 'workers-ai',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: '@cf/zai-org/glm-4.7-flash',
    temperature: 0.3,
    temperatureEnabled: false,
    maxTokens: 512,
  },
  notify: {
    enabled: false,
    onHandoff: true,
    onError: false,
    webhook: '',
    telegramToken: '',
    telegramChat: '',
    emailTo: '',
    emailFrom: '',
    resendKey: '',
    windowMinutes: 10,
  },
  limits: {
    perIpPerDay: 300,
    maxInputChars: 1500,
  },
};

/**
 * Shallow-merge stored JSON over defaults so old rows keep working after upgrades.
 * 把库里存的 JSON 浅合并到默认值上：升级后老数据不用迁移也不会缺字段。
 */
export function mergeConfig(raw: unknown): SiteConfig {
  const base = structuredClone(DEFAULT_CONFIG);
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Record<string, unknown>;
  for (const group of Object.keys(base) as (keyof SiteConfig)[]) {
    const incoming = src[group];
    if (incoming && typeof incoming === 'object') {
      Object.assign(base[group] as object, incoming as object);
    }
  }
  return base;
}

/**
 * Config safe to hand to a browser: model and notification credentials are stripped.
 * 可以安全发给浏览器的配置：模型和通知相关的凭证全部清空。
 */
export function publicConfig(cfg: SiteConfig): SiteConfig {
  const copy = structuredClone(cfg);
  copy.model.apiKey = '';
  copy.notify = {
    ...copy.notify,
    enabled: false,
    webhook: '',
    telegramToken: '',
    telegramChat: '',
    emailTo: '',
    emailFrom: '',
    resendKey: '',
  };
  return copy;
}