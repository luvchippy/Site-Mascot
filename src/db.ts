import type { Env } from './env';

export interface SiteRow {
  id: string;
  name: string;
  public_key: string;
  origin: string;
  config: string;
  provider_id: string;
  created_at: number;
  updated_at: number;
}

export interface ProviderRow {
  id: string;
  name: string;
  /** Wire format: openai | anthropic | responses | workers-ai / 协议类型 */
  kind: string;
  base_url: string;
  api_key: string;
  model: string;
  temperature: number;
  /** 0 = omit the temperature param, 1 = send it / 0=不发 temperature，1=发送 */
  temperature_enabled: number;
  max_tokens: number;
  /** CSV of declared capabilities, currently "text" and/or "image" / 声明能力，逗号分隔 */
  caps: string;
  /** Override of the chat path ('' = default for `kind`) / 自定义对话路径（空=按协议默认） */
  route_path: string;
  /** Path for GET models ('' = /v1/models) / 获取模型列表的路径（空=/v1/models） */
  models_path: string;
  /** Custom header carrying the API key ('' = Authorization: Bearer / x-api-key) / 携带 API Key 的自定义请求头 */
  auth_header: string;
  created_at: number;
  updated_at: number;
}

/* ------------------------------------------ embedding config / 向量嵌入配置 */

/**
 * One row per mascot describing how to embed knowledge chunks.
 * 每个客服娘一行，描述如何为知识块生成向量。
 */
export interface EmbeddingConfigRow {
  site_id: string;
  /** workers-ai | custom | off */
  mode: string;
  model: string;
  base_url: string;
  api_key: string;
  /** Header carrying api_key ('' = Authorization: Bearer) / 携带 API Key 的请求头（空=Bearer） */
  auth_header: string;
  /** Override of the embeddings path ('' = automatic) / 嵌入接口路径（空=自动） */
  path: string;
  updated_at: number;
}

export async function getEmbeddingConfig(env: Env, siteId: string): Promise<EmbeddingConfigRow | null> {
  if (!siteId) return null;
  return await env.DB.prepare('SELECT * FROM embedding_configs WHERE site_id = ?').bind(siteId).first<EmbeddingConfigRow>();
}

export async function saveEmbeddingConfig(env: Env, row: Omit<EmbeddingConfigRow, 'updated_at'>) {
  await env.DB.prepare(
    `INSERT INTO embedding_configs (site_id, mode, model, base_url, api_key, auth_header, path, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(site_id) DO UPDATE SET
       mode = excluded.mode,
       model = excluded.model,
       base_url = excluded.base_url,
       api_key = excluded.api_key,
       auth_header = excluded.auth_header,
       path = excluded.path,
       updated_at = excluded.updated_at`,
  )
    .bind(row.site_id, row.mode, row.model, row.base_url, row.api_key, row.auth_header, row.path, Date.now())
    .run();
}

/* ------------------------------------------ providers / 模型提供商 */

export async function listProviders(env: Env): Promise<ProviderRow[]> {
  const r = await env.DB.prepare('SELECT * FROM providers ORDER BY created_at ASC').all<ProviderRow>();
  return r.results ?? [];
}

export async function getProvider(env: Env, id: string): Promise<ProviderRow | null> {
  if (!id) return null;
  return await env.DB.prepare('SELECT * FROM providers WHERE id = ?').bind(id).first<ProviderRow>();
}

export async function createProvider(env: Env, p: Omit<ProviderRow, 'created_at' | 'updated_at'>) {
  const t = Date.now();
  await env.DB.prepare(
    `INSERT INTO providers (id, name, kind, base_url, api_key, model, temperature, temperature_enabled, max_tokens, caps, route_path, models_path, auth_header, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      p.id, p.name, p.kind, p.base_url, p.api_key, p.model, p.temperature, p.temperature_enabled,
      p.max_tokens, p.caps, p.route_path, p.models_path, p.auth_header, t, t,
    )
    .run();
}

export async function updateProvider(
  env: Env,
  id: string,
  patch: Partial<Omit<ProviderRow, 'id' | 'created_at' | 'updated_at'>>,
) {
  const current = await getProvider(env, id);
  if (!current) return null;
  await env.DB.prepare(
    `UPDATE providers SET name = ?, kind = ?, base_url = ?, api_key = ?, model = ?, temperature = ?, temperature_enabled = ?,
       max_tokens = ?, caps = ?, route_path = ?, models_path = ?, auth_header = ?, updated_at = ? WHERE id = ?`,
  )
    .bind(
      patch.name ?? current.name,
      patch.kind ?? current.kind,
      patch.base_url ?? current.base_url,
      patch.api_key ?? current.api_key,
      patch.model ?? current.model,
      patch.temperature ?? current.temperature,
      patch.temperature_enabled ?? current.temperature_enabled,
      patch.max_tokens ?? current.max_tokens,
      patch.caps ?? current.caps,
      patch.route_path ?? current.route_path,
      patch.models_path ?? current.models_path,
      patch.auth_header ?? current.auth_header,
      Date.now(),
      id,
    )
    .run();
  return await getProvider(env, id);
}

export async function deleteProvider(env: Env, id: string) {
  await env.DB.batch([
    env.DB.prepare('UPDATE sites SET provider_id = ? WHERE provider_id = ?').bind('', id),
    env.DB.prepare('DELETE FROM providers WHERE id = ?').bind(id),
  ]);
}

export async function providerUsage(env: Env, id: string): Promise<number> {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM sites WHERE provider_id = ?').bind(id).first<{ n: number }>();
  return row?.n ?? 0;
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
  patch: { name?: string; origin?: string; config?: string; public_key?: string; provider_id?: string },
) {
  const current = await getSite(env, id);
  if (!current) return null;
  await env.DB.prepare(
    'UPDATE sites SET name = ?, origin = ?, config = ?, public_key = ?, provider_id = ?, updated_at = ? WHERE id = ?',
  )
    .bind(
      patch.name ?? current.name,
      patch.origin ?? current.origin,
      patch.config ?? current.config,
      patch.public_key ?? current.public_key,
      patch.provider_id ?? current.provider_id,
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
    // 0.3 tables and uploads: deleting a mascot must not leave orphan rows.
    // 0.3 的新表与上传：删除客服娘不能留下孤儿行。
    env.DB.prepare('DELETE FROM questions WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM model_usage WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM embedding_configs WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM uploads WHERE site_id = ?').bind(id),
    env.DB.prepare('DELETE FROM sites WHERE id = ?').bind(id),
  ]);
}

/* ----------------------------------------------- docs / 知识库文档 */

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
  chunks: { id: string; ord: number; body: string; n: number; embedding?: string; embeddingModel?: string }[],
) {
  if (!chunks.length) return;
  const stmt = env.DB.prepare(
    'INSERT INTO chunks (id, site_id, doc_id, ord, body, n, embedding, embedding_model) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  // D1 batch limit is generous; slice keeps individual batches small.
  // D1 单次 batch 的上限其实很宽松，这里切片只是让每批小一点、失败重试更便宜。
  for (let i = 0; i < chunks.length; i += 50) {
    const slice = chunks.slice(i, i + 50);
    await env.DB.batch(
      slice.map((c) => stmt.bind(c.id, siteId, docId, c.ord, c.body, c.n, c.embedding ?? '', c.embeddingModel ?? '')),
    );
  }
}

export async function deleteDoc(env: Env, siteId: string, docId: string) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM chunks WHERE site_id = ? AND doc_id = ?').bind(siteId, docId),
    env.DB.prepare('DELETE FROM docs WHERE site_id = ? AND id = ?').bind(siteId, docId),
  ]);
}

/* --------------------------------------------- faq / 常见问答对 */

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

/* ------------------------------------------ messages / 访客会话消息 */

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

/* -------------------------------------------- keys / 服务端 API 密钥 */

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

/* ------------------------------------------------ usage / 每日用量 */

export async function bumpUsage(env: Env, siteId: string, day: string, ip: string): Promise<number> {
  // Upsert then read back, so the caller gets the running total for this ip+day.
  // 先 upsert 再读回，调用方拿到的就是当日该 ip 的累计提问数，可以直接比限额。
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

/* ------------------------------------------ ephemeral uploads / 临时上传 */

export interface UploadRow {
  id: string;
  site_id: string;
  session: string;
  mime: string;
  bytes: number;
  data: string;
  created_at: number;
  expires_at: number;
}

/**
 * Drop this site's expired uploads. Cheap (indexed on site_id + expires_at) and
 * called from the upload and chat paths, so a site with traffic never keeps a
 * stale image around.
 *
 * 清掉本站过期的上传。走 (site_id, expires_at) 索引，很便宜；上传和对话两条路径都会调，
 * 所以有流量的站不会留着陈旧图片。
 */
export async function purgeUploads(env: Env, siteId: string, now = Date.now()): Promise<void> {
  await env.DB.prepare('DELETE FROM uploads WHERE site_id = ? AND expires_at < ?').bind(siteId, now).run();
}

export async function saveUpload(env: Env, row: UploadRow): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO uploads (id, site_id, session, mime, bytes, data, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(row.id, row.site_id, row.session, row.mime, row.bytes, row.data, row.created_at, row.expires_at)
    .run();
}

/** An upload is only readable by the site (and session) that created it. / 上传只有创建它的站（和会话）能读。 */
export async function getUpload(env: Env, siteId: string, id: string): Promise<UploadRow | null> {
  return await env.DB.prepare('SELECT * FROM uploads WHERE id = ? AND site_id = ? AND expires_at > ?')
    .bind(id, siteId, Date.now())
    .first<UploadRow>();
}

/** "When the conversation ends, delete the pictures." / 「会话结束就把图片删掉。」 */
export async function clearUploads(env: Env, siteId: string, session: string): Promise<void> {
  await env.DB.prepare('DELETE FROM uploads WHERE site_id = ? AND session = ?').bind(siteId, session).run();
}
