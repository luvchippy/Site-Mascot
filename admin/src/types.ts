export interface SiteConfig {
  brand: { name: string; avatar: string; accent: string; theme: 'auto' | 'light' | 'dark' };
  launcher: {
    side: 'right' | 'left';
    bottom: number;
    size: number;
    peek: boolean;
    animation: 'slide' | 'fade' | 'scale';
    speed: number;
  };
  panel: {
    width: number;
    radius: number;
    title: string;
    subtitle: string;
    greeting: string;
    placeholder: string;
    sound: boolean;
    notify: boolean;
    sources: boolean;
    autoOpen: boolean;
    autoOpenDelay: number;
  };
  prompt: {
    system: string;
    tone: 'warm' | 'neutral' | 'concise';
    language: 'auto' | 'zh' | 'en';
    fallback: string;
    handoff: string;
  };
  contact: { email: string; url: string; label: string };
  model: {
    provider: 'workers-ai' | 'openai' | 'anthropic' | 'responses' | 'demo';
    baseUrl: string;
    apiKey: string;
    model: string;
    temperature: number;
    temperatureEnabled?: boolean;
    maxTokens: number;
    routePath?: string;
    modelsPath?: string;
    caps?: string[];
  };
  notify: {
    enabled: boolean;
    onHandoff: boolean;
    onError: boolean;
    webhook: string;
    telegramToken: string;
    telegramChat: string;
    emailTo: string;
    emailFrom: string;
    resendKey: string;
    windowMinutes: number;
  };
  limits: { perIpPerDay: number; maxInputChars: number };
}

export interface Site {
  id: string;
  name: string;
  public_key: string;
  origin: string;
  provider_id: string;
  config: SiteConfig;
  created_at: number;
  updated_at: number;
  provider_name?: string;
  provider_model?: string;
  provider_kind?: string;
}

/** Wire format the endpoint speaks. / 端点使用的协议。 */
export type ProviderKind = 'openai' | 'anthropic' | 'responses' | 'workers-ai';

/** Declared capability. / 声明的能力。 */
export type ProviderCap = 'text' | 'image';

export interface Provider {
  id: string;
  name: string;
  kind: ProviderKind;
  base_url: string;
  api_key: string;
  model: string;
  temperature: number;
  /** Whether the temperature parameter is sent at all / 是否发送温度参数 */
  temperature_enabled?: boolean;
  max_tokens: number;
  /** Custom chat path ('' = default) / 自定义对话路径（空=默认） */
  route_path?: string;
  /** Path for GET models ('' = /v1/models) / 获取模型列表的路径（空=/v1/models） */
  models_path?: string;
  /** Custom header carrying the API key, e.g. api-key ('' = Authorization: Bearer) / 携带 API Key 的自定义请求头 */
  auth_header?: string;
  /** Stored as CSV server-side, always an array here. / 服务端存 CSV，这里始终是数组。 */
  caps?: ProviderCap[];
  created_at?: number;
  updated_at?: number;
  in_use?: number;
}

/** Embedding backend + vector index status for one mascot. / 某个客服娘的向量嵌入后端与索引状态。 */
export interface EmbeddingStatus {
  mode: 'workers-ai' | 'custom' | 'off';
  model: string;
  baseUrl: string;
  authHeader: string;
  path: string;
  hasKey: boolean;
  key: string;
  available: boolean;
  workersAi: boolean;
  models: { id: string; label: string }[];
  total: number;
  embedded: number;
}

export interface EmbeddingSearchHit {
  docId: string;
  title: string;
  score: number;
  vector: number | null;
  snippet: string;
}

export interface DocRow {
  id: string;
  title: string;
  source: string;
  kind: string;
  chars: number;
  created_at: number;
}

export interface FaqRow {
  id: string;
  q: string;
  a: string;
  ord: number;
}

export interface KeyRow {
  id: string;
  name: string;
  prefix: string;
  created_at: number;
  last_used: number | null;
}

export interface SiteBundle {
  site: Site;
  docs: DocRow[];
  faqs: FaqRow[];
  keys: KeyRow[];
}

export interface Stats {
  daily: { day: string; chats: number; visitors: number }[];
  totalAnswers: number;
}

/** 0.3: one model call record aggregated. / 0.3：模型调用的聚合记录。 */
export interface UsageSummary {
  totals: {
    calls: number;
    failed: number;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    avgMs: number;
  };
  daily: { day: string; calls: number; tokens: number; failed: number }[];
  byModel: { model: string; providerKind: string; calls: number; tokens: number; avgMs: number; failed: number }[];
  byProvider: { providerId: string; providerName: string; calls: number; tokens: number; failed: number }[];
}

export interface UsageWorkspace extends UsageSummary {
  sites: { siteId: string; siteName: string; calls: number; tokens: number; failed: number }[];
}

/** 0.3: a visitor question worth the operator's attention. / 0.3：值得运营者关注的访客问题。 */
export interface QuestionRow {
  id: string;
  site_id: string;
  session: string;
  text: string;
  norm: string;
  answer: string;
  source: string;
  hits: number;
  handoff: number;
  starred: number;
  resolved: number;
  count: number;
  created_at: number;
  updated_at: number;
}

export interface ImportantQuestion {
  id: string;
  siteId: string;
  siteName: string;
  text: string;
  source: string;
  count: number;
  handoff: number;
  starred: number;
}

export interface AnswerResponse {
  reply: string;
  model: string;
  provider: string;
  sources: { title: string; score: number }[];
  handoff: boolean;
  error?: string;
}

/**
 * Runtime-variable self check served by GET /api/setup.
 * GET /api/setup 返回的运行时变量自检结果。
 */
export interface SetupStatus {
  ready: boolean;
  database: boolean;
  schema: boolean;
  adminUser: string;
  missing: string[];
  docs: string;
  consolePath: string;
}
/** 0.3: one visitor conversation in the visitor log. / 0.3：访客记录里的一条会话。 */
export interface ConversationSummary {
  session: string;
  messages: number;
  startedAt: number;
  lastAt: number;
  lastQuestion: string;
  lastAnswer: string;
  handoff: boolean;
  openQuestion: boolean;
}

export interface ConversationMessage {
  id: string;
  role: string;
  body: string;
  sources: string;
  created_at: number;
}
