import type { Env } from './env';

export interface SiteRow {
  id: string;
  name: string;
  public_key: string;
  origin: string;
  config: string;
  created_at: number;
  updated_at: number;
}

export async function listSites(env: Env) {
  const r = await env.DB.prepare(
    'SELECT id, name, public_key, origin, created_at, updated_at FROM sites ORDER BY created_at ASC',
  ).all<Omit<SiteRow, 'config'>>();
  return r.results ?? [];
}

export async function getSite(env: Env, id: string): Promise<SiteRow | null> {
  return await env.DB.prepare('SELECT * FROM sites WHERE id = ?').bind(id).first<SiteRow>();
}

export async function getSiteByKey(env: Env, key: string): Promise<SiteRow | null> {
  return await env.DB.prepare('SELECT * FROM sites WHERE public_key = ?').bind(key).first<SiteRow>();
}

export async function createSite(env: Env, id: string, name: string, publicKey: string, origin: string, config: string) {
  const t = Date.now();
  await env.DB.prepare(
    'INSERT INTO sites (id, name, public_key, origin, config, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, name, publicKey, origin, config, t, t)
    .run();
}

export async function updateSite(
  env: Env,
  id: string,
  patch: { name?: string; origin?: string; config?: string; public_key?: string },
) {
  const current = await getSite(env, id);
  if (!current) return null;
  await env.DB.prepare('UPDATE sites SET name = ?, origin = ?, config = ?, public_key = ?, updated_at = ? WHERE id = ?')
    .bind(
      patch.name ?? current.name,
      patch.origin ?? current.origin,
      patch.config ?? current.config,
      patch.public_key ?? current.public_key,
      Date.now(),
      id,
    )
    .run();
  return await getSite(env, id);
}

export async function deleteSite(env: Env, id: string) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM chunks WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM docs WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM faqs WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM messages WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM api_keys WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM usage WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM sites WHERE id = ?').bind(id),
  ]);
}

/* ------------------------------------------------------------------ docs */

export async function listDocs(env: Env, siteId: string) {
  const r = await env.DB.prepare(
    'SELECT id, title, source, kind, chars, created_at FROM docs WHERE site_id = ? ORDER BY created_at DESC',
  )
    .bind(siteId)
    .all();
  return r.results ?? [];
}

export async function insertDoc(
  env: Env,
  doc: { id: string; siteId: string; title: string; source: string; kind: string; chars: number },
) {
  await env.DB.prepare(
    'INSERT INTO docs (id, site_id, title, source, kind, chars, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(doc.id, doc.siteId, doc.title, doc.source, doc.kind, doc.chars, Date.now())
    .run();
}

export async function insertChunks(
  env: Env,
  siteId: string,
  docId: string,
  chunks: { id: string; ord: number; body: string; n: number }[],
) {
  if (!chunks.length) return;
  const stmt = env.DB.prepare('INSERT INTO chunks (id, site_id, doc_id, ord, body, n) VALUES (?, ?, ?, ?, ?, ?)');
  // D1 batch limit is generous; slice keeps individual batches small.
  for (let i = 0; i < chunks.length; i += 50) {
    const slice = chunks.slice(i, i + 50);
    await env.DB.batch(slice.map((c) => stmt.bind(c.id, siteId, docId, c.ord, c.body, c.n)));
  }
}

export async function deleteDoc(env: Env, siteId: string, docId: string) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM chunks WHERE site_id = ? AND doc_id = ?').bind(siteId, docId),
    env.DB.prepare('DELETE FROM docs WHERE site_id = ? AND id = ?').bind(siteId, docId),
  ]);
}

/* ------------------------------------------------------------------- faq */

export async function listFaqs(env: Env, siteId: string) {
  const r = await env.DB.prepare('SELECT id, q, a, ord FROM faqs WHERE site_id = ? ORDER BY ord ASC, rowid ASC')
    .bind(siteId)
    .all<{ id: string; q: string; a: string; ord: number }>();
  return r.results ?? [];
}

export async function replaceFaqs(env: Env, siteId: string, items: { q: string; a: string }[]) {
  await env.DB.prepare('DELETE FROM faqs WHERE site_id = ?').bind(siteId).run();
  const stmt = env.DB.prepare('INSERT INTO faqs (id, site_id, q, a, ord) VALUES (?, ?, ?, ?, ?)');
  const rows = items
    .filter((x) => x.q.trim() && x.a.trim())
    .map((x, i) => stmt.bind(crypto.randomUUID(), siteId, x.q.trim(), x.a.trim(), i));
  if (rows.length) await env.DB.batch(rows);
}

/* -------------------------------------------------------------- messages */

export async function saveMessage(
  env: Env,
  m: { id: string; siteId: string; session: string; role: string; body: string; sources: string },
) {
  await env.DB.prepare(
    'INSERT INTO messages (id, site_id, session, role, body, sources, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(m.id, m.siteId, m.session, m.role, m.body, m.sources, Date.now())
    .run();
}

export async function recentMessages(env: Env, siteId: string, limit = 40) {
  const r = await env.DB.prepare(
    'SELECT session, role, body, created_at FROM messages WHERE site_id = ? ORDER BY created_at DESC LIMIT ?',
  )
    .bind(siteId, limit)
    .all();
  return (r.results ?? []).reverse();
}

/* ------------------------------------------------------------------ keys */

export async function listApiKeys(env: Env, siteId: string) {
  const r = await env.DB.prepare(
    'SELECT id, name, prefix, created_at, last_used FROM api_keys WHERE site_id = ? ORDER BY created_at DESC',
  )
    .bind(siteId)
    .all();
  return r.results ?? [];
}

export async function insertApiKey(
  env: Env,
  k: { id: string; siteId: string; name: string; prefix: string; hash: string },
) {
  await env.DB.prepare(
    'INSERT INTO api_keys (id, site_id, name, prefix, hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(k.id, k.siteId, k.name, k.prefix, k.hash, Date.now())
    .run();
}

export async function deleteApiKey(env: Env, siteId: string, id: string) {
  await env.DB.prepare('DELETE FROM api_keys WHERE site_id = ? AND id = ?').bind(siteId, id).run();
}

export async function siteByKeyHash(env: Env, hash: string) {
  return await env.DB.prepare('SELECT site_id, id, last_used FROM api_keys WHERE hash = ?')
    .bind(hash)
    .first<{ site_id: string; id: string; last_used: number | null }>();
}

export async function touchApiKey(env: Env, id: string) {
  await env.DB.prepare('UPDATE api_keys SET last_used = ? WHERE id = ?').bind(Date.now(), id).run();
}

/* ----------------------------------------------------------------- usage */

export async function bumpUsage(env: Env, siteId: string, day: string, ip: string): Promise<number> {
  await env.DB.prepare(
    'INSERT INTO usage (site_id, day, ip, chats) VALUES (?, ?, ?, 1) ON CONFLICT(site_id, day, ip) DO UPDATE SET chats = chats + 1',
  )
    .bind(siteId, day, ip)
    .run();
  const row = await env.DB.prepare('SELECT chats FROM usage WHERE site_id = ? AND day = ? AND ip = ?')
    .bind(siteId, day, ip)
    .first<{ chats: number }>();
  return row?.chats ?? 1;
}

export async function stats(env: Env, siteId: string, days = 7) {
  const from = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const r = await env.DB.prepare(
    'SELECT day, SUM(chats) AS chats, COUNT(DISTINCT ip) AS visitors FROM usage WHERE site_id = ? AND day >= ? GROUP BY day ORDER BY day ASC',
  )
    .bind(siteId, from)
    .all<{ day: string; chats: number; visitors: number }>();
  const total = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE site_id = ? AND role = ?')
    .bind(siteId, 'assistant')
    .first<{ n: number }>();
  return { daily: r.results ?? [], totalAnswers: total?.n ?? 0 };
}