import { Hono } from 'hono';
import type { Context } from 'hono';
import type { Env, SiteConfig } from '../env';
import { mergeConfig, DEFAULT_CONFIG } from '../env';
import { checkCredentials, clearCookie, isAdmin, sessionCookie, signSession } from '../auth';
import { newApiKey, newId, newPublicKey, sha256 } from '../id';
import {
  createSite, deleteApiKey, deleteDoc, deleteSite, getSite, insertApiKey, insertChunks, insertDoc,
  listApiKeys, listDocs, listFaqs, listSites, replaceFaqs, stats, updateSite,
  createProvider, deleteProvider, getProvider, listProviders, providerUsage, updateProvider,
  saveEmbeddingConfig,
} from '../db';
import { WORKERS_AI_MODELS, complete } from '../providers';
import { chunkText, search, tokenize } from '../retrieval';
import {
  DEFAULT_EMBEDDING_MODEL,
  WORKERS_AI_EMBEDDING_MODELS,
  embedTexts,
  embeddingAvailable,
  embeddingKey,
  loadEmbeddingSettings,
  serializeEmbedding,
} from '../embeddings';
import { extractLinks, fetchPage, htmlToText, pageTitle } from '../html';
import { answer, configOf } from '../chat';
import { normalizeTurns } from '../prompt';
import { deleteConversation, deleteQuestion, getConversation, importantQuestions, listConversations, listQuestions, updateQuestion, usageBySite, usageSummary } from '../insights';

const api = new Hono<{ Bindings: Env }>();

/** Tolerant JSON body reader: a malformed or missing body becomes `{}`.
 *  宽容的 JSON body 读取器：畸形或空 body 一律当成 `{}`，别为了报错打断调用方。 */
async function readBody<T extends object>(c: Context<{ Bindings: Env }>): Promise<Partial<T>> {
  try {
    const raw = await c.req.text();
    return raw ? (JSON.parse(raw) as Partial<T>) : {};
  } catch {
    return {};
  }
}

/**
 * One level of merging per config group, so a partial PATCH cannot wipe a group.
 * 每个配置组做一层合并，这样局部 PATCH 不会把整个组（比如 notify）清空。
 */
function deepMerge<T extends object>(base: T, patch: Record<string, unknown>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    const current = out[key];
    const bothObjects =
      value && typeof value === 'object' && !Array.isArray(value) &&
      current && typeof current === 'object' && !Array.isArray(current);
    out[key] = bothObjects ? { ...(current as object), ...(value as object) } : value;
  }
  return out as T;
}

/* --------------------------------------------------------- auth / 登录 */

const attempts = new Map<string, { n: number; until: number }>();

api.post('/login', async (c) => {
  // The console's setup screen handles this before login, but keep the API
  // honest if someone calls it directly.
  // 正常流程里配置页会先处理这个；如果直接调接口，也要如实返回。
  if (!c.env.ADMIN_PASSWORD) {
    return c.json(
      {
        error: 'setup_required',
        message: 'Set ADMIN_PASSWORD as a Worker secret, then reload.',
        messageZh: '请先把 ADMIN_PASSWORD 设为 Worker Secret，然后刷新页面。',
      },
      503,
    );
  }

  const ip = c.req.header('cf-connecting-ip') || 'local';
  const rec = attempts.get(ip);
  if (rec && rec.n >= 8 && rec.until > Date.now()) {
    return c.json({ error: 'Too many attempts. Wait a minute and try again.' }, 429);
  }

  const body = await readBody<{ username?: string; password?: string }>(c);
  const ok = checkCredentials(c.env, body.username || 'admin', body.password || '');
  if (!ok) {
    const next = rec && rec.until > Date.now() ? { n: rec.n + 1, until: rec.until } : { n: 1, until: Date.now() + 60_000 };
    attempts.set(ip, next);
    return c.json({ error: 'Wrong username or password.' }, 401);
  }

  attempts.delete(ip);
  const token = await signSession(c.env, body.username || 'admin');
  const secure = new URL(c.req.url).protocol === 'https:';
  c.header('set-cookie', sessionCookie(token, secure));
  return c.json({ ok: true, user: body.username || 'admin' });
});

api.post('/logout', (c) => {
  c.header('set-cookie', clearCookie());
  return c.json({ ok: true });
});

/* ----------------------------------------------- auth gate / 登录校验闸门 */

api.use('*', async (c, next) => {
  if (!(await isAdmin(c))) return c.json({ error: 'unauthorized' }, 401);
  await next();
});

api.get('/me', (c) =>
  c.json({
    ok: true,
    configured: !!c.env.ADMIN_PASSWORD,
    adminUser: c.env.ADMIN_USER || 'admin',
    mock: c.env.SITEMASCOT_MOCK === '1',
    ai: !!c.env.AI,
  }),
);

/* ------------------------------------------------------- sites / 站点 */

api.get('/sites', async (c) => {
  const rows = await c.env.DB.prepare(
    `SELECT s.id, s.name, s.public_key, s.origin, s.provider_id, s.created_at, s.updated_at,
            p.name AS provider_name, p.model AS provider_model, p.kind AS provider_kind
       FROM sites s LEFT JOIN providers p ON p.id = s.provider_id
      ORDER BY s.created_at ASC`,
  ).all();
  return c.json({ sites: rows.results ?? [] });
});

api.post('/sites', async (c) => {
  const body = await readBody<{ name?: string; origin?: string }>(c);
  const name = (body.name || '').trim() || 'My website';
  const id = newId('s');
  await createSite(c.env, id, name, newPublicKey(), (body.origin || '').trim(), JSON.stringify(DEFAULT_CONFIG));
  return c.json({ site: await getSite(c.env, id) });
});

api.get('/sites/:id', async (c) => {
  const site = await getSite(c.env, c.req.param('id'));
  if (!site) return c.json({ error: 'not found' }, 404);
  return c.json({
    site: { ...site, config: configOf(site) },
    docs: await listDocs(c.env, site.id),
    faqs: await listFaqs(c.env, site.id),
    keys: await listApiKeys(c.env, site.id),
  });
});

api.patch('/sites/:id', async (c) => {
  const id = c.req.param('id');
  const site = await getSite(c.env, id);
  if (!site) return c.json({ error: 'not found' }, 404);

  const body = await readBody<{
    name?: string;
    origin?: string;
    providerId?: string;
    config?: Partial<SiteConfig>;
    rotate?: boolean;
  }>(c);

  const config = body.config ? mergeConfig(deepMerge(configOf(site), body.config as Record<string, unknown>)) : undefined;
  const updated = await updateSite(c.env, id, {
    name: body.name?.trim(),
    origin: body.origin?.trim(),
    config: config ? JSON.stringify(config) : undefined,
    public_key: body.rotate ? newPublicKey() : undefined,
    provider_id: body.providerId,
  });
  return c.json({ site: updated ? { ...updated, config: configOf(updated) } : null });
});

api.delete('/sites/:id', async (c) => {
  await deleteSite(c.env, c.req.param('id'));
  return c.json({ ok: true });
});

/* ----------------------------------------- providers / 模型提供商 */

/**
 * One provider row as the console sees it: key masked, capabilities as an array.
 * caps is stored as CSV because SQLite has no array type.
 *
 * 控制台看到的提供商结构：key 打码，能力转成数组。caps 以 CSV 存库，因为 SQLite 没有数组类型。
 */
function providerOut<T extends { api_key: string; caps?: string; temperature_enabled?: number; route_path?: string; models_path?: string; auth_header?: string }>(p: T) {
  const rest = p as unknown as Record<string, unknown>;
  return {
    ...rest,
    api_key: p.api_key ? '••••••' : '',
    caps: (p.caps || 'text').split(',').map((s) => s.trim()).filter(Boolean),
    temperature_enabled: !!p.temperature_enabled,
    route_path: p.route_path || '',
    models_path: p.models_path || '',
    auth_header: p.auth_header || '',
  };
}

/**
 * Header name used to carry the API key. Only RFC 7230 token characters are
 * allowed, so a typo cannot inject a second header.
 * 携带 API Key 的请求头名。只允许 HTTP 头名字的合法字符，避免拼写错误注入额外请求头。
 */
function normalizeAuthHeader(value: unknown): string {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v) return '';
  return /^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,64}$/.test(v) ? v : '';
}

api.get('/providers', async (c) => {
  const rows = await listProviders(c.env);
  const withUsage = await Promise.all(
    rows.map(async (p) => ({ ...providerOut(p), in_use: await providerUsage(c.env, p.id) })),
  );
  return c.json({ providers: withUsage });
});

/** Every wire format the worker can speak. / Worker 支持的协议列表。 */
const KINDS = ['openai', 'anthropic', 'responses', 'workers-ai'] as const;
type ProviderKind = (typeof KINDS)[number];

function normalizeKind(value: unknown): ProviderKind | undefined {
  return typeof value === 'string' && (KINDS as readonly string[]).includes(value) ? (value as ProviderKind) : undefined;
}

/**
 * Capability declaration, stored as CSV. Always keeps "text" - a provider that
 * cannot produce text is not usable here.
 *
 * 能力声明，存成 CSV。「text」永远保留——不会产出文本的提供商在这儿没用。
 */
function normalizeCaps(value: unknown): string {
  const list = Array.isArray(value) ? value.map(String) : [];
  const caps = new Set(['text']);
  if (list.includes('image')) caps.add('image');
  return [...caps].join(',');
}

api.post('/providers', async (c) => {
  const body = await readBody<{
    name?: string;
    kind?: string;
    caps?: string[];
    baseUrl?: string;
    apiKey?: string;
    model?: string;
    temperature?: number;
    temperatureEnabled?: boolean;
    maxTokens?: number;
    routePath?: string;
    modelsPath?: string;
    authHeader?: string;
  }>(c);

  const name = (body.name || '').trim();
  if (!name) return c.json({ error: 'Give the provider a name.' }, 400);
  const kind = normalizeKind(body.kind) ?? 'openai';
  const model = (body.model || '').trim();
  if (!model) {
    return c.json({ error: 'A provider needs a model id - check the provider\'s docs for the exact name.' }, 400);
  }
  if (kind !== 'workers-ai' && !(body.baseUrl || '').trim()) {
    return c.json({ error: 'An HTTP provider needs a base URL, e.g. https://api.deepseek.com/v1' }, 400);
  }
  // Local runtimes (Ollama, LM Studio, vLLM) live on localhost/LAN and have no
  // key to paste. Anywhere else, a key is still required - that is what the
  // "paste the key it gave you" step in the form is about.
  // 本地运行时（Ollama、LM Studio、vLLM）跑在 localhost/局域网里，没有 Key 可填。
  // 其它地址仍然必须给 Key——表单里「把它给你的 Key 粘进来」说的就是这件事。
  const baseUrl = (body.baseUrl || '').trim();
  const localEndpoint = /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(baseUrl);
  if (kind !== 'workers-ai' && !localEndpoint && !(body.apiKey || '').trim()) {
    return c.json(
      {
        error: 'Paste the API key for this endpoint, or point the base URL at a local runtime such as http://localhost:11434/v1.',
        errorZh: '请粘贴这个端点的 API Key；如果地址是本机运行时（如 http://localhost:11434/v1），可以留空。',
      },
      400,
    );
  }

  const id = newId('p');
  await createProvider(c.env, {
    id,
    name,
    kind,
    base_url: (body.baseUrl || '').trim(),
    api_key: (body.apiKey || '').trim(),
    model,
    temperature: Math.min(Math.max(Number(body.temperature ?? 0.3), 0), 1.5),
    temperature_enabled: body.temperatureEnabled ? 1 : 0,
    max_tokens: Math.min(Math.max(Number(body.maxTokens ?? 512), 64), 2048),
    caps: normalizeCaps(body.caps),
    route_path: (body.routePath || '').trim(),
    models_path: (body.modelsPath || '').trim(),
    auth_header: normalizeAuthHeader(body.authHeader),
  });
  const created = await getProvider(c.env, id);
  return c.json({ provider: created ? providerOut(created) : null });
});

api.patch('/providers/:id', async (c) => {
  const body = await readBody<{
    name?: string;
    kind?: string;
    caps?: string[];
    baseUrl?: string;
    apiKey?: string;
    model?: string;
    temperature?: number;
    temperatureEnabled?: boolean;
    maxTokens?: number;
    routePath?: string;
    modelsPath?: string;
    authHeader?: string;
  }>(c);

  // An empty apiKey means "keep the stored one" - the UI never sees it back.
  // apiKey 为空表示「保留库里那把」，因为前端从来拿不到明文 key。
  const patch: Parameters<typeof updateProvider>[2] = {
    name: body.name?.trim(),
    kind: normalizeKind(body.kind),
    base_url: body.baseUrl?.trim(),
    model: body.model?.trim(),
  };
  if (Array.isArray(body.caps)) patch.caps = normalizeCaps(body.caps);
  if (typeof body.apiKey === 'string' && body.apiKey.trim() && !body.apiKey.includes('•')) {
    patch.api_key = body.apiKey.trim();
  }
  if (typeof body.temperature === 'number') patch.temperature = Math.min(Math.max(body.temperature, 0), 1.5);
  if (typeof body.maxTokens === 'number') patch.max_tokens = Math.min(Math.max(body.maxTokens, 64), 2048);
  if (typeof body.temperatureEnabled === 'boolean') patch.temperature_enabled = body.temperatureEnabled ? 1 : 0;
  if (typeof body.routePath === 'string') patch.route_path = body.routePath.trim();
  if (typeof body.modelsPath === 'string') patch.models_path = body.modelsPath.trim();
  if (typeof body.authHeader === 'string') patch.auth_header = normalizeAuthHeader(body.authHeader);

  const updated = await updateProvider(c.env, c.req.param('id'), patch);
  if (!updated) return c.json({ error: 'not found' }, 404);
  return c.json({ provider: providerOut(updated) });
});

api.delete('/providers/:id', async (c) => {
  await deleteProvider(c.env, c.req.param('id'));
  return c.json({ ok: true });
});

/**
 * One tiny round-trip so the operator can see whether the key works.
 * 只发一次极小的请求，让运营者当场看出这把 key 到底通不通。
 */
api.post('/providers/:id/test', async (c) => {
  const provider = await getProvider(c.env, c.req.param('id'));
  if (!provider) return c.json({ error: 'not found' }, 404);

  const cfg = mergeConfig({});
  cfg.model = {
    provider:
      provider.kind === 'workers-ai'
        ? 'workers-ai'
        : provider.kind === 'anthropic' || provider.kind === 'responses'
          ? provider.kind
          : 'openai',
    baseUrl: provider.base_url,
    apiKey: provider.api_key,
    model: provider.model,
    temperature: provider.temperature,
    temperatureEnabled: !!provider.temperature_enabled,
    maxTokens: Math.min(provider.max_tokens, 64),
    routePath: provider.route_path || '',
    authHeader: provider.auth_header || '',
  };

  try {
    const started = Date.now();
    const out = await complete(c.env, cfg, 'You are a connectivity probe. Reply with exactly: OK', [
      { role: 'user', content: 'ping' },
    ]);
    return c.json({ ok: true, ms: Date.now() - started, model: out.model, sample: out.text.slice(0, 120) });
  } catch (err) {
    return c.json({ ok: false, error: (err as Error).message }, 400);
  }
});

/**
 * "Fetch models": ask an endpoint for its model list so the operator picks a
 * real model id instead of typing one from memory.
 *
 * GET {base}/{modelsPath} with the provider's key. Default modelsPath is
 * /v1/models; providers like Zhipu publish theirs under /v4/models.
 *
 * 「获取模型」：问端点要模型列表，运营者从真实模型里挑，而不是凭记忆手打。
 * 默认请求 {base}/v1/models；智谱这类提供商的列表在 /v4/models。
 */
api.post('/providers/models', async (c) => {
  const body = await readBody<{
    id?: string;
    baseUrl?: string;
    apiKey?: string;
    modelsPath?: string;
    kind?: string;
    authHeader?: string;
  }>(c);

  // Saved provider: use its key (the UI never gets the plaintext back).
  // 已保存的提供商：用它库里的 Key（前端拿不到明文）。
  let baseUrl = (body.baseUrl || '').trim();
  let apiKey = (body.apiKey || '').trim();
  let modelsPath = (body.modelsPath || '').trim();
  let kind = (body.kind || '').trim();
  let authHeader = normalizeAuthHeader(body.authHeader);
  if (body.id) {
    const provider = await getProvider(c.env, body.id);
    if (!provider) return c.json({ error: 'not found' }, 404);
    baseUrl = baseUrl || provider.base_url;
    if (!apiKey || apiKey.includes('•')) apiKey = provider.api_key;
    modelsPath = modelsPath || provider.models_path || '';
    kind = kind || provider.kind;
    authHeader = authHeader || provider.auth_header || '';
  }

  // Workers AI has no URL to query: the model catalogue is built into the Worker.
  // Workers AI 没有可请求的 URL：模型清单内置在 Worker 里。
  if (kind === 'workers-ai') {
    return c.json({ url: 'workers-ai', models: WORKERS_AI_MODELS });
  }

  if (!/^https?:\/\//i.test(baseUrl)) {
    return c.json(
      { error: 'Enter a Base URL first, e.g. https://api.deepseek.com/v1', errorZh: '请先填写 Base URL，例如 https://api.deepseek.com/v1' },
      400,
    );
  }

  // Join base + path; respect a path the operator typed verbatim.
  // 拼接 base 与路径；运营者自己填的路径原样保留。
  // When no path is given: if the Base URL already ends with a version segment
  // (/v1, /v4, …) the models list lives at `{base}/models`; otherwise at
  // `{base}/v1/models`. Zhipu's base (`…/api/paas/v4`) therefore works as-is
  // and `/v4/models` can still be typed explicitly.
  // 留空时：Base URL 已经以版本段（/v1、/v4…）结尾就用 `{base}/models`，
  // 否则用 `{base}/v1/models`。智谱 `…/api/paas/v4` 因此开箱即用，
  // 也可以显式填 `/v4/models`。
  const base = baseUrl.replace(/\/+$/, '');
  let autoPath = '/v1/models';
  try {
    const basePath = new URL(base).pathname.replace(/\/+$/, '');
    if (/\/v\d+$/.test(basePath)) autoPath = '/models';
  } catch {
    // Malformed URL is reported by the fetch below.
    // 畸形地址会被下面的 fetch 报错。
  }
  const path = (modelsPath || autoPath).replace(/^\/+/, '');
  const url = `${base}/${path}`;

  const headers: Record<string, string> = {};
  if (apiKey) {
    if (authHeader) {
      // A custom header replaces the default Authorization: Bearer (some
      // gateways, e.g. Dots, reject requests that carry a Bearer header).
      // 自定义请求头会替代默认的 Authorization: Bearer（有些网关，例如 Dots，
      // 会拒绝带 Bearer 头的请求）。
      headers[authHeader] = apiKey;
    } else if (kind === 'anthropic') {
      headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
    } else {
      headers.authorization = `Bearer ${apiKey}`;
    }
  }

  let res: Response;
  try {
    res = await fetch(url, { headers });
  } catch (err) {
    return c.json(
      { error: `Could not reach ${url}: ${(err as Error).message}`, errorZh: `无法连接 ${url}：${(err as Error).message}` },
      400,
    );
  }
  const text = await res.text();
  if (!res.ok) {
    return c.json(
      { error: `${url} returned ${res.status}: ${text.slice(0, 200)}`, errorZh: `${url} 返回 ${res.status}：${text.slice(0, 200)}` },
      400,
    );
  }

  // Accept the common shapes: { data: [{ id }] } (OpenAI), { data: [{ id/name }] }
  // (Anthropic), { models: [...] } / { result: [...] } (others).
  // 兼容常见结构：OpenAI 的 data[].id、Anthropic 的 data[].id、其它家的 models[]/result[]。
  let models: string[] = [];
  try {
    const json = JSON.parse(text) as Record<string, unknown>;
    const list = (json.data ?? json.models ?? json.result ?? []) as unknown[];
    models = list
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const o = item as Record<string, unknown>;
          return String(o.id ?? o.name ?? '');
        }
        return '';
      })
      .filter(Boolean);
  } catch {
    // Non-JSON body: report it instead of pretending we found nothing.
    // 非 JSON 响应：如实报告，而不是假装没找到。
    return c.json(
      { error: `${url} did not return JSON; check the Models path.`, errorZh: `${url} 返回的不是 JSON，请检查「模型列表」路径。` },
      400,
    );
  }
  return c.json({ url, models: [...new Set(models)].slice(0, 500) });
});

/* ---------------------------------------------- knowledge / 知识库 */

async function ingest(
  env: Env,
  siteId: string,
  input: { title: string; source: string; kind: string; text: string },
) {
  // Ingest = one docs row + N chunks rows; a document with no chunk is useless,
  // so an empty body returns null instead of writing a header row.
  // 入库 = 一条 docs 记录 + 若干条 chunks；没有块的文档等于没用，
  // 所以空正文直接返回 null，不写这种空壳记录。
  const text = input.text.trim();
  if (!text) return null;
  const docId = newId('d');
  const parts = chunkText(text);
  await insertDoc(env, {
    id: docId,
    siteId,
    title: input.title.slice(0, 160) || 'Untitled',
    source: input.source.slice(0, 300),
    kind: input.kind,
    chars: text.length,
  });
  // Embed the chunks for semantic retrieval (RAG). If the embedding model is not
  // available (no AI binding, mock mode, custom endpoint down) the chunks are
  // stored without vectors and the keyword search keeps working.
  // 为语义检索（RAG）生成块向量。嵌入模型不可用（没有 AI 绑定、mock 模式、
  // 自定义接口不通）时，块照常入库只是不带向量，关键词检索仍然可用。
  const settings = await loadEmbeddingSettings(env, siteId);
  const key = embeddingKey(settings);
  const vectors = await embedTexts(env, settings, parts);
  const embedded = vectors ? parts.length : 0;
  await insertChunks(
    env,
    siteId,
    docId,
    parts.map((body, i) => ({
      id: newId('c'),
      ord: i,
      body,
      n: tokenize(body).length,
      embedding: vectors ? serializeEmbedding(vectors[i]) : '',
      embeddingModel: vectors ? key : '',
    })),
  );
  return { id: docId, chunks: parts.length, chars: text.length, embedded };
}

api.get('/sites/:id/docs', async (c) => c.json({ docs: await listDocs(c.env, c.req.param('id')) }));

/**
 * Vector index status for one mascot: the active embedding backend, model,
 * and how many chunks already have a vector from the current model.
 * 某个客服娘的向量索引状态：当前使用的嵌入后端、模型，以及多少知识块已有当前模型的向量。
 */
api.get('/sites/:id/embeddings', async (c) => {
  const siteId = c.req.param('id');
  const settings = await loadEmbeddingSettings(c.env, siteId);
  const key = embeddingKey(settings);
  const row = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN embedding != '' AND embedding_model = ? THEN 1 ELSE 0 END) AS embedded
     FROM chunks WHERE site_id = ?`,
  )
    .bind(key, siteId)
    .first<{ total: number; embedded: number }>();
  return c.json({
    mode: settings.mode,
    model: settings.model,
    baseUrl: settings.mode === 'custom' ? settings.baseUrl : '',
    authHeader: settings.authHeader,
    path: settings.path,
    hasKey: !!settings.apiKey,
    key,
    available: embeddingAvailable(c.env, settings),
    workersAi: !!c.env.AI,
    models: WORKERS_AI_EMBEDDING_MODELS,
    total: row?.total ?? 0,
    embedded: row?.embedded ?? 0,
  });
});

/**
 * Save the embedding backend for one mascot:
 *   mode: workers-ai (free Workers AI binding) | custom (OpenAI-compatible /embeddings) | off
 * The saved key is never returned; an empty/masked apiKey keeps the stored one.
 *
 * 保存某个客服娘的向量嵌入后端：
 *   mode：workers-ai（免费 Workers AI 绑定）| custom（OpenAI 兼容 /embeddings）| off
 * 已保存的 Key 不会回传；apiKey 留空或为掩码时保留库里那把。
 */
api.put('/sites/:id/embeddings', async (c) => {
  const siteId = c.req.param('id');
  const site = await getSite(c.env, siteId);
  if (!site) return c.json({ error: 'not found' }, 404);
  const body = await readBody<{
    mode?: string;
    model?: string;
    baseUrl?: string;
    apiKey?: string;
    authHeader?: string;
    path?: string;
  }>(c);
  const current = await loadEmbeddingSettings(c.env, siteId);
  const mode: 'workers-ai' | 'custom' | 'off' =
    body.mode === 'custom' || body.mode === 'off' || body.mode === 'workers-ai' ? body.mode : current.mode;
  const model = (body.model ?? current.model ?? '').trim() || DEFAULT_EMBEDDING_MODEL;
  const baseUrl = (body.baseUrl ?? current.baseUrl ?? '').trim();
  if (mode === 'custom' && !/^https?:\/\//i.test(baseUrl)) {
    return c.json(
      {
        error: 'A custom embedding endpoint needs a Base URL, e.g. https://api.openai.com/v1',
        errorZh: '自定义嵌入模型需要填 Base URL，例如 https://api.openai.com/v1',
      },
      400,
    );
  }
  const incomingKey = (body.apiKey || '').trim();
  const apiKey = incomingKey && !incomingKey.includes('•') ? incomingKey : current.apiKey;
  const authHeader = typeof body.authHeader === 'string' ? normalizeAuthHeader(body.authHeader) : current.authHeader;
  const path = typeof body.path === 'string' ? body.path.trim() : current.path;
  await saveEmbeddingConfig(c.env, {
    site_id: siteId,
    mode,
    model,
    base_url: baseUrl,
    api_key: apiKey,
    auth_header: authHeader,
    path,
  });
  const saved = await loadEmbeddingSettings(c.env, siteId);
  const key = embeddingKey(saved);
  const row = await c.env.DB.prepare(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN embedding != '' AND embedding_model = ? THEN 1 ELSE 0 END) AS embedded
     FROM chunks WHERE site_id = ?`,
  )
    .bind(key, siteId)
    .first<{ total: number; embedded: number }>();
  return c.json({
    ok: true,
    mode: saved.mode,
    model: saved.model,
    baseUrl: saved.mode === 'custom' ? saved.baseUrl : '',
    authHeader: saved.authHeader,
    path: saved.path,
    hasKey: !!saved.apiKey,
    key,
    available: embeddingAvailable(c.env, saved),
    workersAi: !!c.env.AI,
    models: WORKERS_AI_EMBEDDING_MODELS,
    total: row?.total ?? 0,
    embedded: row?.embedded ?? 0,
  });
});

/**
 * Quick test of the saved embedding backend: embeds "ping" and reports the
 * vector size and latency. Nothing is written to the knowledge base.
 * 测试当前保存的嵌入后端：嵌入 "ping"，返回维度与耗时，不写入知识库。
 */
api.post('/sites/:id/embeddings/test', async (c) => {
  const siteId = c.req.param('id');
  const settings = await loadEmbeddingSettings(c.env, siteId);
  if (!embeddingAvailable(c.env, settings)) {
    return c.json(
      {
        ok: false,
        error: 'The embedding model is not available in this environment.',
        errorZh: '当前环境无法使用这个向量模型（检查 Workers AI 绑定或自定义接口地址）。',
      },
      400,
    );
  }
  const started = Date.now();
  const vecs = await embedTexts(c.env, settings, ['ping']);
  if (!vecs || !vecs[0]) {
    return c.json(
      {
        ok: false,
        error: 'The embedding model did not answer.',
        errorZh: '向量模型没有返回结果，请检查模型 ID、地址和 Key。',
      },
      400,
    );
  }
  return c.json({ ok: true, dims: vecs[0].length, ms: Date.now() - started, key: embeddingKey(settings) });
});

/**
 * (Re)build the vectors for every chunk of this mascot with the saved backend.
 * Cheap for small knowledge bases: chunks are embedded in batches of 20.
 * 用当前保存的后端为这个客服娘的所有知识块重新生成向量。
 * 知识库不大时很便宜：每批 20 块调用嵌入模型。
 */
api.post('/sites/:id/embeddings', async (c) => {
  const siteId = c.req.param('id');
  const settings = await loadEmbeddingSettings(c.env, siteId);
  const key = embeddingKey(settings);
  if (!embeddingAvailable(c.env, settings)) {
    return c.json(
      {
        available: false,
        error: 'Embeddings are unavailable: Workers AI is not bound, or the custom endpoint has no Base URL.',
        errorZh: '向量嵌入不可用：没有 Workers AI 绑定，或自定义嵌入模型没有填写 Base URL。',
      },
      400,
    );
  }
  const rows = await c.env.DB.prepare(
    'SELECT id, body FROM chunks WHERE site_id = ? ORDER BY ord ASC, rowid ASC LIMIT 2000',
  )
    .bind(siteId)
    .all<{ id: string; body: string }>();
  const chunks = rows.results ?? [];
  let embedded = 0;
  const update = c.env.DB.prepare('UPDATE chunks SET embedding = ?, embedding_model = ? WHERE id = ?');
  for (let i = 0; i < chunks.length; i += 20) {
    const slice = chunks.slice(i, i + 20);
    const vectors = await embedTexts(c.env, settings, slice.map((ch) => ch.body));
    if (!vectors) {
      return c.json(
        {
          available: true,
          model: key,
          total: chunks.length,
          embedded,
          error: 'The embedding model stopped answering.',
          errorZh: '向量模型调用失败，已中止。请检查模型 ID、Base URL 和 Key。',
        },
        502,
      );
    }
    await c.env.DB.batch(slice.map((ch, j) => update.bind(serializeEmbedding(vectors[j]), key, ch.id)));
    embedded += slice.length;
  }
  return c.json({ available: true, model: key, total: chunks.length, embedded });
});

/**
 * Try the retrieval for one question without spending model tokens: returns the
 * fused hits with document titles, cosine score (when the vector search found
 * them) and a short snippet. Handy to see whether RAG finds the right page.
 * 不花模型 Token 的检索测试：返回融合后的命中（标题、余弦相似度、摘要），
 * 用来确认 RAG 有没有找对页面。
 */
api.post('/sites/:id/embeddings/search', async (c) => {
  const siteId = c.req.param('id');
  const body = await readBody<{ query?: string }>(c);
  const query = (body.query || '').trim();
  if (!query) return c.json({ error: 'Give a question to search for.', errorZh: '请输入要检索的问题。' }, 400);
  const settings = await loadEmbeddingSettings(c.env, siteId);
  const hits = await search(c.env, siteId, query, 6);
  const docIds = [...new Set(hits.map((h) => h.docId))];
  const titles = new Map<string, string>();
  if (docIds.length) {
    const marks = docIds.map(() => '?').join(',');
    const rows = await c.env.DB.prepare(`SELECT id, title FROM docs WHERE id IN (${marks})`)
      .bind(...docIds)
      .all<{ id: string; title: string }>();
    for (const row of rows.results ?? []) titles.set(row.id, row.title);
  }
  return c.json({
    mode: settings.mode,
    model: settings.model,
    key: embeddingKey(settings),
    hits: hits.map((h) => ({
      docId: h.docId,
      title: titles.get(h.docId) || '',
      score: Math.round(h.score * 1000) / 1000,
      vector: h.vector === undefined ? null : Math.round(h.vector * 1000) / 1000,
      snippet: h.body.slice(0, 160),
    })),
  });
});

api.post('/sites/:id/docs/text', async (c) => {
  const siteId = c.req.param('id');
  const body = await readBody<{ title?: string; body?: string; kind?: string }>(c);
  if (!body.body?.trim()) return c.json({ error: 'Body is empty.' }, 400);
  const doc = await ingest(c.env, siteId, {
    title: body.title || 'Pasted text',
    source: '',
    kind: body.kind || 'text',
    text: body.body,
  });
  return c.json({ doc });
});

api.post('/sites/:id/docs/url', async (c) => {
  const siteId = c.req.param('id');
  const body = await readBody<{ url?: string; crawl?: boolean; max?: number }>(c);
  const url = (body.url || '').trim();
  if (!/^https?:\/\//i.test(url)) return c.json({ error: 'Give a full http(s) URL.' }, 400);

  const max = Math.min(Math.max(body.max ?? (body.crawl ? 10 : 1), 1), 20);
  const queued: string[] = [url];
  const seen = new Set<string>();
  const added: { title: string; chunks: number }[] = [];
  const failed: { url: string; reason: string }[] = [];

  // Breadth-first crawl, one level deep: `max` caps how many pages get indexed,
  // and the queue cap keeps a link farm from turning into an endless walk.
  // 广度优先爬一层：`max` 限制最终入库的页数，队列上限则防止链接农场把爬虫变成无底洞。
  while (queued.length && added.length < max) {
    const next = queued.shift()!;
    if (seen.has(next)) continue;
    seen.add(next);
    try {
      const page = await fetchPage(next);
      const text = htmlToText(page.html);
      if (text.length < 80) throw new Error('No readable text found');
      const title = pageTitle(page.html, next);
      const doc = await ingest(c.env, siteId, { title, source: page.finalUrl, kind: 'url', text });
      if (doc) added.push({ title, chunks: doc.chunks });
      if (body.crawl) {
        for (const link of extractLinks(page.html, page.finalUrl, 25)) {
          if (!seen.has(link) && queued.length + added.length < max * 2) queued.push(link);
        }
      }
    } catch (err) {
      failed.push({ url: next, reason: (err as Error).message });
    }
  }

  return c.json({ added, failed, pages: added.length });
});

api.delete('/sites/:id/docs/:docId', async (c) => {
  await deleteDoc(c.env, c.req.param('id'), c.req.param('docId'));
  return c.json({ ok: true });
});

/* --------------------------------------------------- faq / 常见问答 */

api.get('/sites/:id/faqs', async (c) => c.json({ faqs: await listFaqs(c.env, c.req.param('id')) }));

api.put('/sites/:id/faqs', async (c) => {
  const siteId = c.req.param('id');
  const body = await readBody<{ items?: { q: string; a: string }[] }>(c);
  await replaceFaqs(c.env, siteId, body.items ?? []);
  return c.json({ faqs: await listFaqs(c.env, siteId) });
});

/* ------------------------------------------------- keys / API 密钥 */

api.get('/sites/:id/keys', async (c) => c.json({ keys: await listApiKeys(c.env, c.req.param('id')) }));

api.post('/sites/:id/keys', async (c) => {
  const siteId = c.req.param('id');
  const body = await readBody<{ name?: string }>(c);
  const raw = newApiKey();
  const id = newId('k');
  await insertApiKey(c.env, {
    id,
    siteId,
    name: (body.name || 'Plugin key').slice(0, 60),
    prefix: raw.slice(0, 10),
    hash: await sha256(raw),
  });
  return c.json({ key: raw, id });
});

api.delete('/sites/:id/keys/:keyId', async (c) => {
  await deleteApiKey(c.env, c.req.param('id'), c.req.param('keyId'));
  return c.json({ ok: true });
});

/* ------------------------------------------------ playground / 测试台 */

api.post('/sites/:id/test', async (c) => {
  const site = await getSite(c.env, c.req.param('id'));
  if (!site) return c.json({ error: 'not found' }, 404);
  const body = await readBody<{ messages?: unknown; config?: Partial<SiteConfig> }>(c);
  const cfg = body.config ? mergeConfig({ ...configOf(site), ...body.config }) : configOf(site);
  const turns = normalizeTurns(
    body.messages ?? [{ role: 'user', content: 'What can you help me with?' }],
    cfg.limits.maxInputChars,
  );
  try {
    const out = await answer(c.env, site, cfg, turns, 'playground');
    return c.json(out);
  } catch (err) {
    return c.json({ error: (err as Error).message }, 400);
  }
});

api.get('/sites/:id/stats', async (c) => c.json(await stats(c.env, c.req.param('id'))));

/* ------------------------------------- 0.3 insights / 访客问题与模型用量 */

/** Recent call volume / tokens for one mascot (last 14 days). / 单个客服娘近 14 天的调用量与 Token。 */
api.get('/sites/:id/usage', async (c) => {
  const days = Math.min(Math.max(Number(c.req.query('days') ?? 14), 1), 90);
  return c.json(await usageSummary(c.env, c.req.param('id'), days));
});

/** Workspace-wide usage overview across every mascot. / 跨所有客服娘的用量总览。 */
api.get('/usage', async (c) => {
  const days = Math.min(Math.max(Number(c.req.query('days') ?? 14), 1), 90);
  const [summary, sites] = await Promise.all([usageSummary(c.env, null, days), usageBySite(c.env, days)]);
  return c.json({ ...summary, sites });
});

/** Important visitor questions for one mascot. / 单个客服娘的重要访客问题。 */
api.get('/sites/:id/questions', async (c) => {
  const status = (c.req.query('status') || 'all') as 'all' | 'open' | 'starred' | 'handoff';
  const limit = Math.min(Math.max(Number(c.req.query('limit') ?? 100), 1), 300);
  return c.json({ questions: await listQuestions(c.env, c.req.param('id'), { status }, limit) });
});

/** Cross-site important questions feed for the overview page. / 总览页用的跨站重要问题。 */
api.get('/questions', async (c) => c.json({ questions: await importantQuestions(c.env, 20) }));

/** Visitor conversations for one mascot (newest first). / 单个客服娘的访客会话记录（最新在前）。 */
api.get('/sites/:id/conversations', async (c) => {
  const limit = Math.min(Math.max(Number(c.req.query('limit') ?? 50), 1), 200);
  const query = (c.req.query('q') || '').slice(0, 100);
  return c.json({ conversations: await listConversations(c.env, c.req.param('id'), limit, query) });
});

/** One conversation transcript, oldest message first. / 某次会话的完整对话记录，最早的在前。 */
api.get('/sites/:id/conversations/:session', async (c) => {
  const messages = await getConversation(c.env, c.req.param('id'), c.req.param('session'));
  return c.json({ messages });
});

api.delete('/sites/:id/conversations/:session', async (c) => {
  await deleteConversation(c.env, c.req.param('id'), c.req.param('session'));
  return c.json({ ok: true });
});

api.patch('/sites/:id/questions/:qid', async (c) => {
  const body = await readBody<{ starred?: boolean; resolved?: boolean }>(c);
  const row = await updateQuestion(c.env, c.req.param('id'), c.req.param('qid'), {
    starred: typeof body.starred === 'boolean' ? body.starred : undefined,
    resolved: typeof body.resolved === 'boolean' ? body.resolved : undefined,
  });
  if (!row) return c.json({ error: 'not found' }, 404);
  return c.json({ question: row });
});

api.delete('/sites/:id/questions/:qid', async (c) => {
  await deleteQuestion(c.env, c.req.param('id'), c.req.param('qid'));
  return c.json({ ok: true });
});

/* ----------------------------------------------- bootstrap / 启动信息 */

api.get('/status', async (c) => {
  const row = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM sites').first<{ n: number }>();
  return c.json({ sites: row?.n ?? 0, ready: true });
});

export default api;