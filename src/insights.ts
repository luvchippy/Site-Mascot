import type { Env } from './env';
import { newId } from './id';

/**
 * 0.3 insights: visitor questions worth remembering and model usage accounting.
 *
 * 0.3 洞察层：值得记住的访客问题 + 模型调用用量记账。
 *
 * Everything here is best-effort: a failure to write an insight must never
 * break a visitor's chat answer, so callers wrap these in try/catch (or
 * waitUntil). Reads go straight to D1 - the dataset is small enough that a
 * few aggregates per page load are cheap and need no background job.
 *
 * 这里的写入都是尽力而为：写洞察失败绝不能打断访客拿到回答，所以调用方用
 * try/catch（或 waitUntil）包住。读取直接查 D1——数据量不大，每次页面加载
 * 做几个聚合很便宜，不需要后台任务。
 */

/** Normalise a question for grouping: lowercase, strip punctuation/spaces. / 归一化问题文本用于分组。 */
export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
    .slice(0, 200);
}

export interface RecordQuestionInput {
  siteId: string;
  session: string;
  text: string;
  answer: string;
  source: string; // 'fallback' | 'handoff' | 'starred'
  hits: number;
  handoff: boolean;
}

/**
 * Record a question that is worth the operator's attention, folding repeats of
 * the same normalised question into one row with a count. Called only for
 * questions that missed retrieval, triggered a hand-off, or were marked
 * important - not for every chat.
 *
 * 记录一条值得运营者注意的问题；同一归一化文本的重复提问折叠成一行并累计次数。
 * 只对检索未命中、触发转人工或标为重要的问题调用，不是每句都记。
 */
export async function recordQuestion(env: Env, q: RecordQuestionInput): Promise<void> {
  const norm = normalizeQuestion(q.text);
  if (!norm) return;
  const now = Date.now();
  const existing = await env.DB.prepare(
    'SELECT id, count FROM questions WHERE site_id = ? AND norm = ? ORDER BY updated_at DESC LIMIT 1',
  )
    .bind(q.siteId, norm)
    .first<{ id: string; count: number }>();

  if (existing) {
    await env.DB.prepare(
      `UPDATE questions
          SET text = ?, answer = ?, source = ?, hits = ?, handoff = ?, count = count + 1, updated_at = ?
        WHERE id = ?`,
    )
      .bind(q.text.slice(0, 500), q.answer.slice(0, 1000), q.source, q.hits, q.handoff ? 1 : 0, now, existing.id)
      .run();
    return;
  }

  await env.DB.prepare(
    `INSERT INTO questions (id, site_id, session, text, norm, answer, source, hits, handoff, starred, resolved, count, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 1, ?, ?)`,
  )
    .bind(
      newId('q'),
      q.siteId,
      q.session.slice(0, 64),
      q.text.slice(0, 500),
      norm,
      q.answer.slice(0, 1000),
      q.source,
      q.hits,
      q.handoff ? 1 : 0,
      now,
      now,
    )
    .run();
}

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

export async function listQuestions(
  env: Env,
  siteId: string,
  filter: { status?: 'all' | 'open' | 'starred' | 'handoff' } = {},
  limit = 100,
): Promise<QuestionRow[]> {
  const where: string[] = ['site_id = ?'];
  const bind: (string | number)[] = [siteId];
  if (filter.status === 'open') where.push('resolved = 0');
  else if (filter.status === 'starred') where.push('starred = 1');
  else if (filter.status === 'handoff') where.push('handoff = 1');
  const rows = await env.DB.prepare(
    `SELECT * FROM questions WHERE ${where.join(' AND ')} ORDER BY starred DESC, updated_at DESC LIMIT ?`,
  )
    .bind(...bind, limit)
    .all<QuestionRow>();
  return rows.results ?? [];
}

/** Update the operator's state on one question (star / resolve). / 改一条问题的运营状态（标星 / 已解决）。 */
export async function updateQuestion(
  env: Env,
  siteId: string,
  id: string,
  patch: { starred?: boolean; resolved?: boolean },
): Promise<QuestionRow | null> {
  const row = await env.DB.prepare('SELECT * FROM questions WHERE id = ? AND site_id = ?')
    .bind(id, siteId)
    .first<QuestionRow>();
  if (!row) return null;
  await env.DB.prepare('UPDATE questions SET starred = ?, resolved = ?, updated_at = ? WHERE id = ?')
    .bind(patch.starred ?? row.starred, patch.resolved ?? row.resolved, Date.now(), id)
    .run();
  return await env.DB.prepare('SELECT * FROM questions WHERE id = ? AND site_id = ?')
    .bind(id, siteId)
    .first<QuestionRow>();
}

export async function deleteQuestion(env: Env, siteId: string, id: string): Promise<void> {
  await env.DB.prepare('DELETE FROM questions WHERE id = ? AND site_id = ?').bind(id, siteId).run();
}

/* ------------------------------------------------ model usage / 模型用量 */

export interface RecordUsageInput {
  siteId: string;
  providerId: string;
  providerKind: string;
  model: string;
  ok: boolean;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  ms: number;
}

export async function recordModelUsage(env: Env, u: RecordUsageInput): Promise<void> {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  await env.DB.prepare(
    `INSERT INTO model_usage (id, site_id, day, provider_id, provider_kind, model, ok, prompt_tokens, completion_tokens, total_tokens, ms, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      newId('u'),
      u.siteId,
      day,
      u.providerId.slice(0, 80),
      u.providerKind.slice(0, 40),
      u.model.slice(0, 120),
      u.ok ? 1 : 0,
      Math.max(0, Math.round(u.promptTokens)),
      Math.max(0, Math.round(u.completionTokens)),
      Math.max(0, Math.round(u.totalTokens)),
      Math.max(0, Math.round(u.ms)),
      now,
    )
    .run();
}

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

/**
 * Usage for the last `days` days for one site (or every site when siteId is
 * empty). Three small GROUP BY queries; the model_usage table is append-only
 * and per-site indexed, so this stays cheap.
 *
 * 某站点（siteId 为空时是全站）最近 days 天的用量。三个小 GROUP BY 查询；
 * model_usage 是只追加、按站点建索引的表，开销很低。
 */
export async function usageSummary(env: Env, siteId: string | null, days = 14): Promise<UsageSummary> {
  const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const siteClause = siteId ? ' AND site_id = ?' : '';
  const siteBind = siteId ? [siteId] : [];

  const totalsRow = await env.DB.prepare(
    `SELECT COUNT(*) AS calls, COALESCE(SUM(ok = 0), 0) AS failed,
            COALESCE(SUM(prompt_tokens), 0) AS promptTokens,
            COALESCE(SUM(completion_tokens), 0) AS completionTokens,
            COALESCE(SUM(total_tokens), 0) AS totalTokens,
            COALESCE(AVG(ms), 0) AS avgMs
       FROM model_usage WHERE day >= ?${siteClause}`,
  )
    .bind(from, ...siteBind)
    .first<{ calls: number; failed: number; promptTokens: number; completionTokens: number; totalTokens: number; avgMs: number }>();

  const dailyRows = await env.DB.prepare(
    `SELECT day, COUNT(*) AS calls, COALESCE(SUM(total_tokens), 0) AS tokens, COALESCE(SUM(ok = 0), 0) AS failed
       FROM model_usage WHERE day >= ?${siteClause} GROUP BY day ORDER BY day ASC`,
  )
    .bind(from, ...siteBind)
    .all<{ day: string; calls: number; tokens: number; failed: number }>();

  const modelRows = await env.DB.prepare(
    `SELECT model, provider_kind AS providerKind, COUNT(*) AS calls,
            COALESCE(SUM(total_tokens), 0) AS tokens, COALESCE(AVG(ms), 0) AS avgMs,
            COALESCE(SUM(ok = 0), 0) AS failed
       FROM model_usage WHERE day >= ?${siteClause}
      GROUP BY model, provider_kind ORDER BY calls DESC LIMIT 20`,
  )
    .bind(from, ...siteBind)
    .all<{ model: string; providerKind: string; calls: number; tokens: number; avgMs: number; failed: number }>();

  const providerRows = await env.DB.prepare(
    `SELECT u.provider_id AS providerId, COALESCE(p.name, '') AS providerName,
            COUNT(*) AS calls, COALESCE(SUM(u.total_tokens), 0) AS tokens, COALESCE(SUM(u.ok = 0), 0) AS failed
       FROM model_usage u LEFT JOIN providers p ON p.id = u.provider_id
      WHERE u.day >= ?${siteId ? ' AND u.site_id = ?' : ''}
      GROUP BY u.provider_id ORDER BY calls DESC LIMIT 20`,
  )
    .bind(from, ...siteBind)
    .all<{ providerId: string; providerName: string; calls: number; tokens: number; failed: number }>();

  return {
    totals: {
      calls: totalsRow?.calls ?? 0,
      failed: totalsRow?.failed ?? 0,
      promptTokens: totalsRow?.promptTokens ?? 0,
      completionTokens: totalsRow?.completionTokens ?? 0,
      totalTokens: totalsRow?.totalTokens ?? 0,
      avgMs: Math.round(totalsRow?.avgMs ?? 0),
    },
    daily: dailyRows.results ?? [],
    byModel: modelRows.results ?? [],
    byProvider: providerRows.results ?? [],
  };
}

/**
 * Cross-site "important questions" feed for the workspace page: newest open
 * questions worth a look, each tagged with the mascot name.
 *
 * 工作区页面的跨站「重要问题」流：最新的待处理问题，带上客服娘名字。
 */
export async function importantQuestions(
  env: Env,
  limit = 12,
): Promise<{ id: string; siteId: string; siteName: string; text: string; source: string; count: number; handoff: number; starred: number }[]> {
  const rows = await env.DB.prepare(
    `SELECT q.id, q.site_id AS siteId, COALESCE(s.name, '') AS siteName, q.text, q.source,
            q.count, q.handoff, q.starred
       FROM questions q LEFT JOIN sites s ON s.id = q.site_id
      WHERE q.resolved = 0
      ORDER BY q.starred DESC, q.updated_at DESC LIMIT ?`,
  )
    .bind(limit)
    .all<{ id: string; siteId: string; siteName: string; text: string; source: string; count: number; handoff: number; starred: number }>();
  return rows.results ?? [];
}

/**
 * Workspace-level usage totals across every site: one row per mascot with its
 * call/token counts, for the overview page.
 *
 * 工作区级用量汇总（跨所有站点）：每位客服娘一行调用数/Token 数，给总览页用。
 */
export async function usageBySite(
  env: Env,
  days = 14,
): Promise<{ siteId: string; siteName: string; calls: number; tokens: number; failed: number }[]> {
  const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const rows = await env.DB.prepare(
    `SELECT u.site_id AS siteId, COALESCE(s.name, '') AS siteName,
            COUNT(*) AS calls, COALESCE(SUM(u.total_tokens), 0) AS tokens, COALESCE(SUM(u.ok = 0), 0) AS failed
       FROM model_usage u LEFT JOIN sites s ON s.id = u.site_id
      WHERE u.day >= ? GROUP BY u.site_id ORDER BY calls DESC LIMIT 30`,
  )
    .bind(from)
    .all<{ siteId: string; siteName: string; calls: number; tokens: number; failed: number }>();
  return rows.results ?? [];
}

/* ------------------------------------------- conversations / 访客记录 */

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

/**
 * Recent visitor conversations for one mascot, newest first. Reads the newest
 * messages (bounded) and folds them by session in JS, then joins question
 * flags (hand-off / still open) by session.
 *
 * 某位客服娘最近的访客会话，最新的在前。读取最新的一批消息（有上限），在 JS 里
 * 按会话折叠，再按会话关联问题标记（是否转人工 / 是否有待处理问题）。
 */
export async function listConversations(
  env: Env,
  siteId: string,
  limit = 50,
  query = '',
): Promise<ConversationSummary[]> {
  const rows = await env.DB.prepare(
    'SELECT session, role, body, created_at FROM messages WHERE site_id = ? ORDER BY created_at DESC LIMIT 600',
  )
    .bind(siteId)
    .all<{ session: string; role: string; body: string; created_at: number }>();

  const qRows = await env.DB.prepare('SELECT session, handoff, resolved FROM questions WHERE site_id = ?')
    .bind(siteId)
    .all<{ session: string; handoff: number; resolved: number }>();
  const flagged = new Map<string, { handoff: boolean; openQuestion: boolean }>();
  for (const q of qRows.results ?? []) {
    const cur = flagged.get(q.session) ?? { handoff: false, openQuestion: false };
    if (q.handoff) cur.handoff = true;
    if (!q.resolved) cur.openQuestion = true;
    flagged.set(q.session, cur);
  }

  const bySession = new Map<string, ConversationSummary>();
  for (const r of rows.results ?? []) {
    const existing = bySession.get(r.session);
    if (existing) {
      existing.messages += 1;
      existing.startedAt = Math.min(existing.startedAt, r.created_at);
      continue;
    }
    if (bySession.size >= limit) continue;
    const flag = flagged.get(r.session);
    bySession.set(r.session, {
      session: r.session,
      messages: 1,
      startedAt: r.created_at,
      lastAt: r.created_at,
      lastQuestion: '',
      lastAnswer: '',
      handoff: !!flag?.handoff,
      openQuestion: !!flag?.openQuestion,
    });
  }

  // Fill in the latest question/answer per session (first match while scanning
  // newest -> oldest).
  for (const r of rows.results ?? []) {
    const c = bySession.get(r.session);
    if (!c) continue;
    if (r.role === 'user' && !c.lastQuestion) c.lastQuestion = r.body;
    if (r.role === 'assistant' && !c.lastAnswer) c.lastAnswer = r.body;
  }

  let list = [...bySession.values()].sort((a, b) => b.lastAt - a.lastAt);
  const needle = query.trim().toLowerCase();
  if (needle) {
    list = list.filter(
      (c) => c.lastQuestion.toLowerCase().includes(needle) || c.lastAnswer.toLowerCase().includes(needle) || c.session.toLowerCase().includes(needle),
    );
  }
  return list;
}

/** Full transcript of one conversation, oldest message first. / 某次会话的完整对话记录，最早的在前。 */
export async function getConversation(env: Env, siteId: string, session: string): Promise<ConversationMessage[]> {
  const rows = await env.DB.prepare(
    'SELECT id, role, body, sources, created_at FROM messages WHERE site_id = ? AND session = ? ORDER BY created_at ASC LIMIT 200',
  )
    .bind(siteId, session)
    .all<ConversationMessage>();
  return rows.results ?? [];
}

/** Delete one conversation (all its messages). / 删除一次会话（它的全部消息）。 */
export async function deleteConversation(env: Env, siteId: string, session: string): Promise<void> {
  await env.DB.prepare('DELETE FROM messages WHERE site_id = ? AND session = ?').bind(siteId, session).run();
}
