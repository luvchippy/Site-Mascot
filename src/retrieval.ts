import type { Env } from './env';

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
}

/**
 * Two-stage retrieval that needs nothing but D1:
 *   1. coarse filter with SQL LIKE on the query tokens (index-free but cheap)
 *   2. BM25 re-rank in JS over the candidates
 *
 * 只靠 D1 就能跑的两段式检索：
 *   1. 先用 SQL LIKE 按查询词做粗筛（不走索引，但足够便宜）
 *   2. 再在 JS 里对候选块做 BM25 重排
 */
export async function search(env: Env, siteId: string, query: string, topK = 6): Promise<Hit[]> {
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