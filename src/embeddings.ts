import type { Env } from './env';
import { getEmbeddingConfig, type EmbeddingConfigRow } from './db';

/**
 * Default embedding model: BGE-M3 from Workers AI.
 * It is multilingual (Chinese + English), 1024 dims, and on the free daily allowance.
 * 默认向量嵌入模型：Workers AI 的 BGE-M3。
 * 支持多语言（中英文）、1024 维，且在每日免费额度内。
 */
export const DEFAULT_EMBEDDING_MODEL = '@cf/baai/bge-m3';

/** Kept for older imports. / 兼容旧引用。 */
export const EMBEDDING_MODEL = DEFAULT_EMBEDDING_MODEL;

/**
 * Embedding models offered for the Workers AI binding.
 * Workers AI 绑定下可选的嵌入模型。
 */
export const WORKERS_AI_EMBEDDING_MODELS: { id: string; label: string }[] = [
  { id: '@cf/baai/bge-m3', label: 'BGE-M3 · multilingual · 1024 dims' },
  { id: '@cf/baai/bge-large-en-v1.5', label: 'BGE Large (English) · 1024 dims' },
  { id: '@cf/baai/bge-base-en-v1.5', label: 'BGE Base (English) · 768 dims' },
  { id: '@cf/baai/bge-small-en-v1.5', label: 'BGE Small (English) · 384 dims' },
  { id: '@cf/qwen/qwen3-embedding-0.6b', label: 'Qwen3 Embedding 0.6B · multilingual' },
  { id: '@cf/pfnet/plamo-embedding-1b', label: 'PLaMo Embedding 1B · Japanese' },
];

export type EmbeddingMode = 'workers-ai' | 'custom' | 'off';

/**
 * Resolved embedding settings for one mascot.
 * 某个客服娘的向量嵌入设置。
 */
export interface EmbeddingSettings {
  mode: EmbeddingMode;
  /** Workers AI model id, or the model id sent to a custom endpoint. / Workers AI 模型 ID，或发给自定义端点的模型 ID */
  model: string;
  baseUrl: string;
  /** Never sent back to the browser by the admin API. / 管理接口永远不会把它发回浏览器 */
  apiKey: string;
  /** Header carrying apiKey ('' = Authorization: Bearer) / 携带 API Key 的请求头（空=Bearer） */
  authHeader: string;
  /** Override of the embeddings path ('' = automatic) / 嵌入接口路径（空=自动） */
  path: string;
}

export const DEFAULT_EMBEDDING_SETTINGS: EmbeddingSettings = {
  mode: 'workers-ai',
  model: DEFAULT_EMBEDDING_MODEL,
  baseUrl: '',
  apiKey: '',
  authHeader: '',
  path: '',
};

/** Build settings from a stored row, filling the built-in defaults. */
export function settingsFromRow(row: EmbeddingConfigRow | null): EmbeddingSettings {
  if (!row) return { ...DEFAULT_EMBEDDING_SETTINGS };
  const mode: EmbeddingMode = row.mode === 'custom' || row.mode === 'off' ? row.mode : 'workers-ai';
  return {
    mode,
    model: row.model || DEFAULT_EMBEDDING_MODEL,
    baseUrl: row.base_url || '',
    apiKey: row.api_key || '',
    authHeader: row.auth_header || '',
    path: row.path || '',
  };
}

/** Load one mascot's embedding settings (defaults when no row exists yet). */
export async function loadEmbeddingSettings(env: Env, siteId: string): Promise<EmbeddingSettings> {
  return settingsFromRow(await getEmbeddingConfig(env, siteId));
}

/**
 * Key stored in chunks.embedding_model. Vectors from a different key are ignored,
 * so switching model never mixes incompatible vectors.
 * 存进 chunks.embedding_model 的标识。不同标识的向量互不比较，
 * 切换模型不会混用不兼容的向量。
 */
export function embeddingKey(settings: EmbeddingSettings): string {
  if (settings.mode === 'off') return '';
  return settings.mode === 'custom' ? `custom:${settings.model}` : settings.model;
}

/**
 * Whether embeddings can actually be computed with these settings in this environment.
 * 当前环境用这套设置能否真的算出向量。
 */
export function embeddingAvailable(env: Env, settings: EmbeddingSettings): boolean {
  if (settings.mode === 'off') return false;
  if (settings.mode === 'workers-ai') return !!env.AI && env.SITEMASCOT_MOCK !== '1';
  return /^https?:\/\//i.test(settings.baseUrl.trim());
}

/** Max characters per chunk sent to the embedding model. */
const MAX_EMBED_CHARS = 4000;

/** Full URL for a custom OpenAI-compatible embeddings endpoint. */
function customEmbeddingsUrl(settings: EmbeddingSettings): string {
  const base = settings.baseUrl.trim().replace(/\/+$/, '');
  const customPath = settings.path.trim();
  if (customPath) {
    if (/^https?:\/\//i.test(customPath)) return customPath;
    return `${base}/${customPath.replace(/^\/+/, '')}`;
  }
  // A Base URL ending in a version segment (/v1, /v4…) already contains the version.
  // Base URL 以版本段（/v1、/v4…）结尾时，路径里不再重复版本号。
  let suffix = '/v1/embeddings';
  try {
    if (/\/v\d+$/.test(new URL(base).pathname.replace(/\/+$/, ''))) suffix = '/embeddings';
  } catch {
    // Malformed URL: fetch below reports the error.
    // 畸形地址由下面的 fetch 报错。
  }
  return `${base}${suffix}`;
}

/**
 * Call an OpenAI-compatible embeddings endpoint:
 *   POST {base}/v1/embeddings  {"model": ..., "input": [text, ...]}
 *   -> {"data": [{"embedding": [..], "index": 0}, ...]}
 * Accepts {"data": [...]} (OpenAI) and {"embeddings": [[...]]} (some gateways).
 * 调用 OpenAI 兼容的嵌入接口，兼容 OpenAI 的 data[].embedding 和部分网关的 embeddings[][]。
 */
async function customEmbed(settings: EmbeddingSettings, texts: string[]): Promise<number[][] | null> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (settings.apiKey) {
    if (settings.authHeader) headers[settings.authHeader] = settings.apiKey;
    else headers.authorization = `Bearer ${settings.apiKey}`;
  }
  const res = await fetch(customEmbeddingsUrl(settings), {
    method: 'POST',
    headers,
    body: JSON.stringify({ model: settings.model, input: texts, encoding_format: 'float' }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    data?: { embedding?: unknown; index?: number }[];
    embeddings?: unknown[];
  };
  if (Array.isArray(data?.data)) {
    const ordered = data.data
      .map((item, i) => ({ item, order: typeof item?.index === 'number' ? item.index : i }))
      .sort((a, b) => a.order - b.order)
      .map((x) => x.item?.embedding);
    if (ordered.length !== texts.length || ordered.some((v) => !Array.isArray(v) || !v.length)) return null;
    return (ordered as unknown[][]).map((vec) => vec.map((v) => Number(v)));
  }
  if (Array.isArray(data?.embeddings)) {
    if (data.embeddings.length !== texts.length) return null;
    if (data.embeddings.some((v) => !Array.isArray(v) || !v.length)) return null;
    return (data.embeddings as unknown[][]).map((vec) => vec.map((v) => Number(v)));
  }
  return null;
}

/**
 * Ask the configured embedding model for an embedding per text.
 * Returns null when embeddings are unavailable or the call fails - callers then
 * keep the keyword (BM25) path.
 * 让配置的嵌入模型为每段文本生成向量。不可用或调用失败时返回 null，
 * 调用方退回关键词（BM25）检索。
 */
export async function embedTexts(
  env: Env,
  settings: EmbeddingSettings,
  texts: string[],
): Promise<number[][] | null> {
  if (!texts.length || !embeddingAvailable(env, settings)) return null;
  const clean = texts.map((t) => String(t || '').slice(0, MAX_EMBED_CHARS));
  const out: number[][] = [];
  try {
    // Batch of 20 keeps requests small; Workers AI accepts up to 100 inputs.
    // 每批 20 条，请求不会太大；Workers AI 单次最多接受 100 条输入。
    for (let i = 0; i < clean.length; i += 20) {
      const slice = clean.slice(i, i + 20);
      let vecs: number[][] | null = null;
      if (settings.mode === 'workers-ai') {
        const res = (await env.AI!.run(settings.model as never, { text: slice })) as { data?: number[][] };
        vecs = Array.isArray(res?.data) ? res.data : null;
      } else {
        vecs = await customEmbed(settings, slice);
      }
      if (!vecs || vecs.length !== slice.length) return null;
      for (const vec of vecs) {
        if (!Array.isArray(vec) || !vec.length) return null;
        out.push(Array.from(vec, (v) => Math.round(Number(v) * 1e6) / 1e6));
      }
    }
    return out;
  } catch {
    return null;
  }
}

/** Cosine similarity of two vectors; 0 when shapes differ or a vector is zero. */
export function cosine(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / Math.sqrt(na * nb);
}

/** Parse the stored JSON vector; null when empty or malformed. */
export function parseEmbedding(raw: string | null | undefined): number[] | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.length && typeof v[0] === 'number' ? (v as number[]) : null;
  } catch {
    return null;
  }
}

/** Serialize a vector for storage. */
export function serializeEmbedding(vec: number[]): string {
  return JSON.stringify(vec);
}
