import type { AnswerResponse, SiteBundle, SiteConfig, Stats, Site, Provider, SetupStatus, UsageSummary, UsageWorkspace, QuestionRow, ImportantQuestion, ConversationSummary, ConversationMessage, EmbeddingStatus, EmbeddingSearchHit } from './types';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  // Every call is same-origin with the session cookie; a non-JSON body (an HTML
  // error page from a proxy, say) is folded into `error` instead of throwing a
  // parse error the UI cannot show.
  // 所有请求都是同源 + 会话 Cookie；body 不是 JSON 时（比如反代返回的 HTML 错误页）
  // 就把原文塞进 error，而不是抛一个前端根本没法显示的解析异常。
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    ...init,
  });
  const text = await res.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text.slice(0, 200) };
  }
  if (!res.ok) {
    // The Worker sends `messageZh` / `errorZh` alongside the English text for the
    // failures a person can actually act on (no database, image not allowed, …).
    // Pick the one that matches the UI language instead of showing English in a
    // Chinese console.
    // Worker 对「人能处理的错误」会同时返回英文与 `messageZh`/`errorZh`。
    // 这里按当前界面语言挑一条，避免中文控制台里冒出英文报错。
    const body = data as { error?: string; message?: string; messageZh?: string; errorZh?: string; code?: string };
    const zh = document.documentElement.lang.toLowerCase().startsWith('zh');
    const text = (zh ? body.messageZh || body.errorZh : '') || body.message || body.error || `Request failed (${res.status})`;
    throw new ApiError(text, res.status, body.error);
  }
  return data as T;
}

export const api = {
  /** Public runtime-config self check - no session required. / 公开自检，无需登录。 */
  setup: () => req<SetupStatus>('/setup'),

  me: () => req<{ ok: boolean; configured: boolean; adminUser: string; mock: boolean; ai: boolean }>('/me'),

  login: (username: string, password: string) =>
    req<{ ok: boolean; user: string }>('/login', { method: 'POST', body: JSON.stringify({ username, password }) }),

  logout: () => req<{ ok: boolean }>('/logout', { method: 'POST' }),

  sites: () => req<{ sites: Omit<Site, 'config'>[] }>('/sites'),

  createSite: (name: string, origin: string) =>
    req<{ site: Site }>('/sites', { method: 'POST', body: JSON.stringify({ name, origin }) }),

  site: (id: string) => req<SiteBundle>(`/sites/${id}`),

  saveSite: (
    id: string,
    patch: { name?: string; origin?: string; config?: SiteConfig; rotate?: boolean; providerId?: string },
  ) => req<{ site: Site }>(`/sites/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),

  providers: () => req<{ providers: Provider[] }>('/providers'),

  createProvider: (p: Partial<Provider>) =>
    req<{ provider: Provider }>('/providers', { method: 'POST', body: JSON.stringify(p) }),

  updateProvider: (id: string, p: Partial<Provider>) =>
    req<{ provider: Provider }>(`/providers/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),

  deleteProvider: (id: string) => req<{ ok: boolean }>(`/providers/${id}`, { method: 'DELETE' }),

  testProvider: (id: string) =>
    req<{ ok: boolean; ms?: number; model?: string; sample?: string; error?: string }>(`/providers/${id}/test`, {
      method: 'POST',
      body: '{}',
    }),

  /** Fetch the model list from an endpoint (saved provider or form values). / 从端点获取模型列表。 */
  discoverModels: (p: {
    id?: string;
    baseUrl?: string;
    apiKey?: string;
    modelsPath?: string;
    kind?: string;
    authHeader?: string;
  }) => req<{ url: string; models: string[] }>('/providers/models', { method: 'POST', body: JSON.stringify(p) }),

  deleteSite: (id: string) => req<{ ok: boolean }>(`/sites/${id}`, { method: 'DELETE' }),

  addText: (id: string, title: string, body: string, kind = 'text') =>
    req<{ doc: { id: string; chunks: number; chars: number } | null }>(`/sites/${id}/docs/text`, {
      method: 'POST',
      body: JSON.stringify({ title, body, kind }),
    }),

  addUrl: (id: string, url: string, crawl: boolean, max: number) =>
    req<{ added: { title: string; chunks: number }[]; failed: { url: string; reason: string }[]; pages: number }>(
      `/sites/${id}/docs/url`,
      { method: 'POST', body: JSON.stringify({ url, crawl, max }) },
    ),

  deleteDoc: (id: string, docId: string) => req<{ ok: boolean }>(`/sites/${id}/docs/${docId}`, { method: 'DELETE' }),

  /** Vector index status for one mascot. / 某个客服娘的向量索引状态。 */
  getEmbeddings: (id: string) => req<EmbeddingStatus>(`/sites/${id}/embeddings`),

  /** Save the embedding backend for one mascot. / 保存某个客服娘的向量嵌入后端。 */
  saveEmbeddings: (
    id: string,
    p: { mode: string; model: string; baseUrl: string; apiKey: string; authHeader: string; path: string },
  ) => req<EmbeddingStatus>(`/sites/${id}/embeddings`, { method: 'PUT', body: JSON.stringify(p) }),

  /** (Re)build vectors for all chunks of one mascot. / 为某个客服娘的所有知识块重新生成向量。 */
  buildEmbeddings: (id: string) =>
    req<{ available: boolean; model: string; total: number; embedded: number; error?: string; errorZh?: string }>(
      `/sites/${id}/embeddings`,
      { method: 'POST', body: '{}' },
    ),

  /** Embed "ping" with the saved embedding backend. / 用当前保存的嵌入后端测试一次。 */
  testEmbeddings: (id: string) =>
    req<{ ok: boolean; dims: number; ms: number; key: string }>(`/sites/${id}/embeddings/test`, {
      method: 'POST',
      body: '{}',
    }),

  /** Run retrieval for a question and see which chunks match. / 试检索一个问题，看命中哪些知识块。 */
  searchEmbeddings: (id: string, query: string) =>
    req<{ mode: string; model: string; key: string; hits: EmbeddingSearchHit[] }>(`/sites/${id}/embeddings/search`, {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  saveFaqs: (id: string, items: { q: string; a: string }[]) =>
    req<{ faqs: { id: string; q: string; a: string; ord: number }[] }>(`/sites/${id}/faqs`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),

  createKey: (id: string, name: string) =>
    req<{ key: string; id: string }>(`/sites/${id}/keys`, { method: 'POST', body: JSON.stringify({ name }) }),

  deleteKey: (id: string, keyId: string) => req<{ ok: boolean }>(`/sites/${id}/keys/${keyId}`, { method: 'DELETE' }),

  test: (id: string, messages: { role: string; content: string }[], config?: SiteConfig) =>
    req<AnswerResponse>(`/sites/${id}/test`, { method: 'POST', body: JSON.stringify({ messages, config }) }),

  stats: (id: string) => req<Stats>(`/sites/${id}/stats`),

  // ---- 0.3 insights / 洞察
  usage: (id: string, days = 14) => req<UsageSummary>(`/sites/${id}/usage?days=${days}`),

  workspaceUsage: (days = 14) => req<UsageWorkspace>(`/usage?days=${days}`),

  questions: (id: string, status: 'all' | 'open' | 'starred' | 'handoff' = 'all') =>
    req<{ questions: QuestionRow[] }>(`/sites/${id}/questions?status=${status}`),

  updateQuestion: (id: string, qid: string, patch: { starred?: boolean; resolved?: boolean }) =>
    req<{ question: QuestionRow }>(`/sites/${id}/questions/${qid}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteQuestion: (id: string, qid: string) =>
    req<{ ok: boolean }>(`/sites/${id}/questions/${qid}`, { method: 'DELETE' }),

  workspaceQuestions: () => req<{ questions: ImportantQuestion[] }>('/questions'),

  conversations: (id: string, q = '') =>
    req<{ conversations: ConversationSummary[] }>(`/sites/${id}/conversations?q=${encodeURIComponent(q)}`),

  conversation: (id: string, session: string) =>
    req<{ messages: ConversationMessage[] }>(`/sites/${id}/conversations/${encodeURIComponent(session)}`),

  deleteConversation: (id: string, session: string) =>
    req<{ ok: boolean }>(`/sites/${id}/conversations/${encodeURIComponent(session)}`, { method: 'DELETE' }),
};