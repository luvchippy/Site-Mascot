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
  brand: {
    name: string;
    avatar: string;          // emoji or image URL
    accent: string;          // hex
    theme: 'auto' | 'light' | 'dark';
  };
  launcher: {
    side: 'right' | 'left';
    bottom: number;          // px from bottom
    size: number;            // px
    peek: boolean;           // half hidden at the edge until hover
    animation: 'slide' | 'fade' | 'scale';
    speed: number;           // ms
  };
  panel: {
    width: number;
    radius: number;
    title: string;
    subtitle: string;
    greeting: string;
    placeholder: string;
    sound: boolean;          // soft chime when the clerk replies
    notify: boolean;         // unread badge on the launcher
    sources: boolean;        // show "read from" chips
    autoOpen: boolean;       // open once after N seconds
    autoOpenDelay: number;
  };
  prompt: {
    system: string;          // extra instructions appended to the built-in rules
    tone: 'warm' | 'neutral' | 'concise';
    language: 'auto' | 'zh' | 'en';
    fallback: string;        // answer when nothing is found
    handoff: string;         // line shown before the contact button
  };
  contact: {
    email: string;
    url: string;
    label: string;
  };
  model: {
    provider: 'workers-ai' | 'openai' | 'demo';
    baseUrl: string;         // OpenAI compatible endpoint
    apiKey: string;          // stored server-side, never sent to browsers
    model: string;
    temperature: number;
    maxTokens: number;
  };
  notify: {
    enabled: boolean;        // master switch
    onHandoff: boolean;      // ping me when a visitor asks for a human / nothing was found
    onError: boolean;        // ping me when the model call fails
    webhook: string;         // any URL, gets a JSON POST (Slack/Discord/Feishu/n8n)
    telegramToken: string;   // bot token from @BotFather
    telegramChat: string;    // chat id
    emailTo: string;
    emailFrom: string;       // must be verified in Resend
    resendKey: string;       // https://resend.com API key
    windowMinutes: number;   // per-conversation cooldown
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
    model: '@cf/qwen/qwen2.5-7b-instruct',
    temperature: 0.3,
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

/** Shallow-merge stored JSON over defaults so old rows keep working after upgrades. */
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

/** Config safe to hand to a browser: model and notification credentials are stripped. */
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