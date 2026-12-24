import type { Env } from './env';

/**
 * Workers AI embedding model used for knowledge-base retrieval (RAG).
 * bge-m3 is multilingual (Chinese + English), 1024 dims and on the Workers AI free allowance.
 * 知识库检索（RAG）使用的 Workers AI 嵌入模型。
 * bge-m3 支持多语言（中英文）、1024 维，且在 Workers AI 免费额度内。
 */
export const EMBEDDING_MODEL = '@cf/baai/bge-m3';

/** Max characters per chunk sent to the embedding model (well within bge-m3's 8192-token window). */
const MAX_EMBED_CHARS = 4000;

/**
 * True when embeddings can be computed: the Workers AI binding exists and we are not
 * running the offline mock used by the smoke test.
 * 能计算向量时返回 true：存在 Workers AI 绑定，且不是冒烟测试用的离线 mock。
 */
export function embeddingsEnabled(env: Env): boolean {
  return !!env.AI && env.SITEMASCOT_MOCK !== '1';
}

/**
 * Ask Workers AI for an embedding per text. Returns null when embeddings are unavailable
 * or the call fails - callers then keep the keyword (BM25) path.
 * 让 Workers AI 为每段文本生成向量。绑定不可用或调用失败时返回 null，
 * 调用方退回关键词（BM25）检索。
 */
export async function embedTexts(env: Env, texts: string[]): Promise<number[][] | null> {
  if (!embeddingsEnabled(env) || !texts.length) return null;
  const clean = texts.map((t) => String(t || '').slice(0, MAX_EMBED_CHARS));
  const out: number[][] = [];
  try {
    // Workers AI accepts up to 100 inputs per request; batching keeps memory small.
    // Workers AI 单次最多接受 100 条输入，分批调用控制内存占用。
    for (let i = 0; i < clean.length; i += 20) {
      const slice = clean.slice(i, i + 20);
      const res = (await env.AI!.run(EMBEDDING_MODEL as never, { text: slice })) as { data?: number[][] };
      const data = res?.data;
      if (!Array.isArray(data) || data.length !== slice.length) return null;
      for (const vec of data) {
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
