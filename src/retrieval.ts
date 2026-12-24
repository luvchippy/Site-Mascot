import type { Env } from './env';
import {
  cosine,
  embedTexts,
  embeddingAvailable,
  embeddingKey,
  loadEmbeddingSettings,
  parseEmbedding,
  type EmbeddingSettings,
} from './embeddings';

// CJK = CJK ideographs + kana; used to give Chinese bigrams extra weight.
// CJK = 中日韩统一表意文字 + 日文假名；用来判断要不要给中文二元组加权。
const CJK = /[\u3400-\u9fff\u3040-\u30ff]/;

const STOP_EN = new Set(
  ('a an and are as at be but by can could do does for from had has have how i if in into is it its ' +
    'me my no not of on or our please so than that the their them then there these this to us was we ' +
    'were what when where which who why will with you your').split(' '),
);

const STOP_CJK = new Set(['的', '了', '是', '在', '我', '有', '和', '就', '不', '人', '都', '一', '上', '也', '很', '到', '说', '要', '去', '吗', '呢', '吧', '啊']);

/**
 * Crude English suffix folding. "returns" -> "return", "shipping" -> "shipp".
 * Chinese needs none of this; it only has to make sure a question that says
 * "return" can meet a page that says "Returns".
 *
 * 粗糙的英文后缀折叠："returns" -> "return"，"shipping" -> "shipp"。
 * 中文完全用不上这套；这里只是保证问句里写 "return"、页面里写 "Returns" 时能碰上。
 */
function stem(word: string): string | null {
  if (word.length < 4 || /[0-9]/.test(word)) return null;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  return null;
}

/**
 * Mixed Chinese/English tokenizer.
 * Latin words are kept whole; CJK runs become unigrams + bigrams, which gives
 * usable recall without pulling in a segmentation dependency.
 *
 * 中英混排的分词器。英文词整词保留；中文连续串切成单字 + 二元组，
 * 不用引分词库也能有可用的召回率。
 */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  const lower = text.toLowerCase();
  for (const m of lower.matchAll(/[a-z0-9][a-z0-9_+-]*/g)) {
    const w = m[0];
    if (w.length > 1 && !STOP_EN.has(w)) {
      out.push(w);
      const s = stem(w);
      if (s && !STOP_EN.has(s)) out.push(s);
    }
  }
  for (const m of lower.matchAll(/[\u3400-\u9fff\u3040-\u30ff]+/g)) {
    const run = m[0];
    for (let i = 0; i < run.length; i++) {
      const ch = run[i];
      if (!STOP_CJK.has(ch)) out.push(ch);
      if (i + 1 < run.length) out.push(run.slice(i, i + 2));
    }
  }
  return out;
}

/**
 * Split long text into overlapping chunks on paragraph boundaries where possible.
 * 把长文本切成互相重叠的小块，尽量切在段落边界上，避免把一句话劈成两半。
 */
export function chunkText(text: string, size = 900, overlap = 120): string[] {
  const clean = text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!clean) return [];
  if (clean.length <= size) return [clean];

  const paras = clean.split(/\n\n+/);
  const chunks: string[] = [];
  let buf = '';
  for (const p of paras) {
    if ((buf + '\n\n' + p).length > size && buf) {
      chunks.push(buf.trim());
      buf = buf.slice(Math.max(0, buf.length - overlap)) + '\n\n' + p;
    } else {
      buf = buf ? `${buf}\n\n${p}` : p;
    }
    while (buf.length > size * 2) {
      chunks.push(buf.slice(0, size).trim());
      buf = buf.slice(size - overlap);
    }
  }
  if (buf.trim()) chunks.push(buf.trim());
  return chunks.filter((c) => c.length > 40);
}

export interface Hit {
  docId: string;
  body: string;
  score: number;
  /** Cosine similarity when the hit came from the embedding search. / 向量检索命中时的余弦相似度。 */
  vector?: number;
}

/**
 * Keyword retrieval that needs nothing but D1:
 *   1. coarse filter with SQL LIKE on the query tokens (index-free but cheap)
 *   2. BM25 re-rank in JS over the candidates
 *
 * 只靠 D1 就能跑的关键词检索：
 *   1. 先用 SQL LIKE 按查询词做粗筛（不走索引，但足够便宜）
 *   2. 再在 JS 里对候选块做 BM25 重排
 */
async function keywordSearch(env: Env, siteId: string, query: string, topK = 60): Promise<Hit[]> {
  const qTokens = [...new Set(tokenize(query))].slice(0, 12);
  if (!qTokens.length) return [];

  // lower() keeps the match case-insensitive: D1 ships SQLite with
  // case_sensitive_like on, so "return" would otherwise miss "Returns".
  // 两边都套 lower() 来忽略大小写：D1 内置的 SQLite 默认 case_sensitive_like 开着，
  // 不然查 "return" 就匹配不到页面里的 "Returns"。
  const like = qTokens.map(() => 'lower(body) LIKE ?').join(' OR ');
  const bind = qTokens.map((t) => `%${t}%`);
  const rows = await env.DB.prepare(
    `SELECT id, doc_id, body FROM chunks WHERE site_id = ? AND (${like}) LIMIT 400`,
  )
    .bind(siteId, ...bind)
    .all<{ id: string; doc_id: string; body: string }>();

  const candidates = rows.results ?? [];
  if (!candidates.length) return [];

  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM chunks WHERE site_id = ?')
    .bind(siteId)
    .first<{ n: number }>();
  const N = Math.max(1, total?.n ?? candidates.length);

  const tokenized = candidates.map((c) => ({ c, toks: tokenize(c.body) }));
  const avgLen = tokenized.reduce((a, x) => a + x.toks.length, 0) / tokenized.length || 1;

  // document frequency over the candidate pool (good enough for re-ranking)
  // 只在候选集内统计文档频率；重排够用了，没必要扫全库。
  const df = new Map<string, number>();
  for (const { toks } of tokenized) {
    const seen = new Set(toks);
    for (const t of qTokens) if (seen.has(t)) df.set(t, (df.get(t) ?? 0) + 1);
  }

  const k1 = 1.4;
  const b = 0.72;
  const hits: Hit[] = [];
  for (const { c, toks } of tokenized) {
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    let score = 0;
    for (const t of qTokens) {
      const f = tf.get(t);
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(t) ?? 0) + 0.5) / ((df.get(t) ?? 0) + 0.5));
      const weight = CJK.test(t) && t.length === 2 ? 1.25 : 1; // bigrams carry the meaning in Chinese
      // 中文里二元组才是语义单位，所以给它们加权。
      score += weight * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * toks.length) / avgLen)));
    }
    if (score > 0) hits.push({ docId: c.doc_id, body: c.body, score });
  }

  hits.sort((x, y) => y.score - x.score);
  if (hits.length) return hits.slice(0, topK);

  // Coarse match found something but no term lined up exactly (plurals, typos,
  // a question phrased differently from the page). Better to answer from these
  // pages than to claim the site knows nothing.
  // 粗筛命中了，但没有任何一个词精确对上（复数、拼写错误、问法和页面写法不同）。
  // 这种时候宁可拿这几页去回答，也不要直接说「站上查不到」。
  return candidates.slice(0, Math.min(3, topK)).map((c) => ({ docId: c.doc_id, body: c.body, score: 0.01 }));
}

/**
 * Minimum cosine similarity for a chunk to count as a semantic match when the
 * keyword search found nothing. bge-m3 puts unrelated Chinese/English sentences
 * around 0.35-0.50 and topical pairs at 0.58-0.85, so 0.55 keeps the useful
 * ones. A false positive is harmless: the system prompt still tells the model to
 * use the fallback when the context does not answer the question.
 *
 * 关键词没命中时，语义命中的最低余弦相似度。bge-m3 下无关句子约 0.35-0.50，
 * 相关句子约 0.58-0.85，所以取 0.55。误召回也无害：系统提示词仍然要求
 * 上下文回答不了问题时使用兜底回答。
 */
const VECTOR_MIN_SCORE = 0.55;

/**
 * Semantic retrieval over chunk embeddings produced by the Workers AI embedding
 * model. Returns [] when embeddings are unavailable (no AI binding, mock mode,
 * no embedded chunks, or a failed call), in which case callers use BM25 alone.
 *
 * 用 Workers AI 嵌入模型生成的块向量做语义检索。向量不可用时
 * （没有 AI 绑定、mock 模式、没有向量化过的块、调用失败）返回 []，
 * 调用方就只用 BM25。
 */
async function vectorSearch(
  env: Env,
  siteId: string,
  query: string,
  settings: EmbeddingSettings,
  key: string,
  topK = 12,
): Promise<Hit[]> {
  if (!key || !embeddingAvailable(env, settings)) return [];
  const queryVec = await embedTexts(env, settings, [query]);
  const q = queryVec?.[0];
  if (!q) return [];
  const rows = await env.DB.prepare(
    "SELECT doc_id, body, embedding FROM chunks WHERE site_id = ? AND embedding != '' AND embedding_model = ? LIMIT 2000",
  )
    .bind(siteId, key)
    .all<{ doc_id: string; body: string; embedding: string }>();
  const hits: Hit[] = [];
  for (const row of rows.results ?? []) {
    const vec = parseEmbedding(row.embedding);
    if (!vec || vec.length !== q.length) continue;
    const sim = cosine(q, vec);
    if (sim > 0) hits.push({ docId: row.doc_id, body: row.body, score: sim, vector: sim });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, topK);
}

/**
 * Hybrid retrieval:
 *   - keyword BM25 over D1 (always)
 *   - semantic cosine similarity over chunk embeddings when Workers AI is bound
 *     and chunks have been embedded
 * When both have hits the rankings are fused with Reciprocal Rank Fusion
 * (1/(60+rank)); when only the vector search hits, matches below
 * VECTOR_MIN_SCORE are dropped; when embeddings are unavailable this is exactly
 * the old BM25 search.
 *
 * 混合检索：
 *   - 关键词 BM25（始终执行）
 *   - 绑定了 Workers AI 且块已向量化时，再加上语义余弦相似度
 * 两边都有结果时用 RRF（1/(60+排名)）融合排序；只有向量命中时丢弃低于
 * VECTOR_MIN_SCORE 的结果；没有向量时与旧版 BM25 完全一致。
 */
export async function search(env: Env, siteId: string, query: string, topK = 6): Promise<Hit[]> {
  const settings = await loadEmbeddingSettings(env, siteId);
  const key = embeddingKey(settings);
  const [keyword, vector] = await Promise.all([
    keywordSearch(env, siteId, query, 60),
    vectorSearch(env, siteId, query, settings, key, Math.max(topK * 2, 12)),
  ]);
  const relevantVector = vector.filter((h) => (h.vector ?? 0) >= VECTOR_MIN_SCORE);
  if (!relevantVector.length) return keyword.slice(0, topK);
  if (!keyword.length) return relevantVector.slice(0, topK);

  // Reciprocal Rank Fusion: a chunk found by both lists rises, and neither list's
  // raw score scale has to be normalised against the other.
  // RRF 融合：同时被两个列表命中的块排名更靠前，且不用把两边的原始分数归一化。
  const K = 60;
  const merged = new Map<string, Hit>();
  const add = (hit: Hit, rank: number) => {
    const key = hit.docId + '\u0000' + hit.body;
    const prev = merged.get(key);
    const rrf = 1 / (K + rank + 1);
    if (prev) {
      prev.score += rrf;
      if (hit.vector !== undefined) prev.vector = hit.vector;
    } else {
      merged.set(key, { ...hit, score: rrf });
    }
  };
  keyword.forEach((hit, i) => add(hit, i));
  relevantVector.forEach((hit, i) => add(hit, i));
  return [...merged.values()].sort((a, b) => b.score - a.score).slice(0, topK);
}

/**
 * Rough character budget so a long answer never blows the model context.
 * 一个粗略的字数预算：拼进去的上下文再长也不会撑爆模型窗口。
 */
export function packContext(hits: Hit[], budget = 6000): string {
  let used = 0;
  const parts: string[] = [];
  for (const h of hits) {
    if (used + h.body.length > budget && parts.length) break;
    parts.push(h.body);
    used += h.body.length;
  }
  return parts.join('\n\n---\n\n');
}