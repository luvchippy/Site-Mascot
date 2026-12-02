import { Hono } from 'hono';
import type { Context } from 'hono';
import type { Env, SiteConfig } from '../env';
import { mergeConfig, DEFAULT_CONFIG } from '../env';
import { checkCredentials, clearCookie, isAdmin, sessionCookie, signSession } from '../auth';
import { newApiKey, newId, newPublicKey, now, sha256 } from '../id';
import {
  createSite, deleteApiKey, deleteDoc, deleteSite, getSite, insertApiKey, insertChunks, insertDoc,
  listApiKeys, listDocs, listFaqs, listSites, replaceFaqs, stats, updateSite,
} from '../db';
import { chunkText, tokenize } from '../retrieval';
import { extractLinks, fetchPage, htmlToText, pageTitle } from '../html';
import { answer, configOf } from '../chat';
import { normalizeTurns } from '../prompt';

const api = new Hono<{ Bindings: Env }>();

/** Tolerant JSON body reader: a malformed or missing body becomes `{}`. */
async function readBody<T extends object>(c: Context<{ Bindings: Env }>): Promise<Partial<T>> {
  try {
    const raw = await c.req.text();
    return raw ? (JSON.parse(raw) as Partial<T>) : {};
  } catch {
    return {};
  }
}

/** One level of merging per config group, so a partial PATCH cannot wipe a group. */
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

/* --------------------------------------------------------------- auth */

const attempts = new Map<string, { n: number; until: number }>();

api.post('/login', async (c) => {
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

/* --------------------------------------------------------- auth gate */

api.use('*', async (c, next) => {
  if (!(await isAdmin(c))) return c.json({ error: 'unauthorized' }, 401);
  await next();
});

api.get('/me', (c) =>
  c.json({
    ok: true,
    configured: !!c.env.ADMIN_PASSWORD,
    adminUser: c.env.ADMIN_USER || 'admin',
    mock: c.env.NOCLERK_MOCK === '1',
    ai: !!c.env.AI,
  }),
);

/* -------------------------------------------------------------- sites */

api.get('/sites', async (c) => c.json({ sites: await listSites(c.env) }));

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
    config?: Partial<SiteConfig>;
    rotate?: boolean;
  }>(c);

  const config = body.config ? mergeConfig(deepMerge(configOf(site), body.config as Record<string, unknown>)) : undefined;
  const updated = await updateSite(c.env, id, {
    name: body.name?.trim(),
    origin: body.origin?.trim(),
    config: config ? JSON.stringify(config) : undefined,
    public_key: body.rotate ? newPublicKey() : undefined,
  });
  return c.json({ site: updated ? { ...updated, config: configOf(updated) } : null });
});

api.delete('/sites/:id', async (c) => {
  await deleteSite(c.env, c.req.param('id'));
  return c.json({ ok: true });
});

/* ------------------------------------------------------------ knowledge */

async function ingest(
  env: Env,
  siteId: string,
  input: { title: string; source: string; kind: string; text: string },
) {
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
  await insertChunks(
    env,
    siteId,
    docId,
    parts.map((body, i) => ({ id: newId('c'), ord: i, body, n: tokenize(body).length })),
  );
  return { id: docId, chunks: parts.length, chars: text.length };
}

api.get('/sites/:id/docs', async (c) => c.json({ docs: await listDocs(c.env, c.req.param('id')) }));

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

/* ------------------------------------------------------------------ faq */

api.get('/sites/:id/faqs', async (c) => c.json({ faqs: await listFaqs(c.env, c.req.param('id')) }));

api.put('/sites/:id/faqs', async (c) => {
  const siteId = c.req.param('id');
  const body = await readBody<{ items?: { q: string; a: string }[] }>(c);
  await replaceFaqs(c.env, siteId, body.items ?? []);
  return c.json({ faqs: await listFaqs(c.env, siteId) });
});

/* ----------------------------------------------------------------- keys */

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

/* ------------------------------------------------------------ playground */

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

/* ------------------------------------------------------------ bootstrap */

api.get('/status', async (c) => {
  const row = await c.env.DB.prepare('SELECT COUNT(*) AS n FROM sites').first<{ n: number }>();
  return c.json({ sites: row?.n ?? 0, ready: true });
});

export default api;