import { Hono } from 'hono';
import type { Context } from 'hono';
import type { Env } from '../env';
import { publicConfig } from '../env';
import { bumpUsage, getSite, getSiteByKey, saveMessage, siteByKeyHash, touchApiKey, type SiteRow } from '../db';
import { sha256, dayKey, newId } from '../id';
import { normalizeTurns } from '../prompt';
import { answer, configOf } from '../chat';
import { deliverHandoff } from '../notify';

const pub = new Hono<{ Bindings: Env }>();
type Ctx = Context<{ Bindings: Env }>;
const VERSION = '0.1.0';

function allowedOrigin(siteOrigin: string, reqOrigin: string | null): { ok: boolean; allow: string } {
  const list = siteOrigin
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (!reqOrigin) return { ok: true, allow: '*' };
  if (!list.length) return { ok: true, allow: reqOrigin };
  const hit = list.some((o) => o === '*' || o === reqOrigin.replace(/\/+$/, ''));
  return { ok: hit, allow: hit ? reqOrigin : 'null' };
}

pub.get('/v1/health', (c) =>
  c.json({ ok: true, name: 'Site-Mascot', version: VERSION, database: !!c.env.DB, ai: !!c.env.AI }),
);

pub.get('/v1/site/:key', async (c) => {
  const site = await getSiteByKey(c.env, c.req.param('key').replace(/\.js$/, ''));
  if (!site) return c.json({ error: 'unknown site' }, 404);
  const { ok, allow } = allowedOrigin(site.origin, c.req.header('origin') ?? null);
  if (!ok) return c.json({ error: 'origin not allowed' }, 403);
  c.header('access-control-allow-origin', allow);
  return c.json({
    site: { id: site.id, name: site.name, key: site.public_key, config: publicConfig(configOf(site)) },
  });
});

pub.options('/v1/chat', (c) => {
  c.header('access-control-allow-origin', c.req.header('origin') || '*');
  c.header('access-control-allow-headers', 'content-type, authorization');
  c.header('access-control-allow-methods', 'POST, OPTIONS');
  c.header('access-control-max-age', '86400');
  return c.body(null, 204);
});

pub.post('/v1/chat', async (c) => {
  const raw = await c.req.text();
  let body: { key?: string; messages?: unknown; session?: string } = {};
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return c.json({ error: 'body must be JSON' }, 400);
  }

  const bearer = c.req.header('authorization')?.replace(/^Bearer\s+/i, '').trim();
  let site: SiteRow | null = null;
  let mode: 'widget' | 'key' = 'widget';
  let keyId = '';

  if (bearer && bearer.startsWith('sm_')) {
    const rec = await siteByKeyHash(c.env, await sha256(bearer));
    if (!rec) return c.json({ error: 'invalid api key', detail: 'Revoked or mistyped key.' }, 401);
    site = await getSite(c.env, rec.site_id);
    keyId = rec.id;
    mode = 'key';
  } else {
    if (!body.key) return c.json({ error: 'missing site key' }, 400);
    site = await getSiteByKey(c.env, String(body.key).replace(/\.js$/, ''));
  }

  if (!site) return c.json({ error: 'unknown site' }, 404);
  if (keyId) c.executionCtx.waitUntil(touchApiKey(c.env, keyId));
  return handleChat(c, site, body.messages, body.session, mode);
});

async function handleChat(
  c: Ctx,
  site: SiteRow,
  messages: unknown,
  sessionRaw: string | undefined,
  mode: 'widget' | 'key',
): Promise<Response> {
  const { ok, allow } = allowedOrigin(site.origin, c.req.header('origin') ?? null);
  if (mode === 'widget' && !ok) return c.json({ error: 'origin not allowed' }, 403);
  c.header('access-control-allow-origin', allow);

  const cfg = configOf(site);
  const ip = c.req.header('cf-connecting-ip') || 'local';
  const session = (sessionRaw || '').slice(0, 64) || newId('sess');

  const used = await bumpUsage(c.env, site.id, dayKey(), `${mode}:${ip}`);
  if (used > cfg.limits.perIpPerDay) {
    return c.json({ error: 'Daily limit reached for this visitor. Try again tomorrow or use the contact email.' }, 429);
  }

  const turns = normalizeTurns(messages, cfg.limits.maxInputChars);
  if (!turns.length) return c.json({ error: 'no messages' }, 400);
  if (turns[turns.length - 1].role !== 'user') {
    return c.json({ error: 'last message must be from the visitor' }, 400);
  }

  await saveMessage(c.env, {
    id: newId('m'),
    siteId: site.id,
    session,
    role: 'user',
    body: turns[turns.length - 1].content,
    sources: '',
  });

  const question = turns[turns.length - 1].content;

  try {
    const out = await answer(c.env, site, cfg, turns, session);

    if (out.handoff) {
      const base = new URL(c.req.url).origin;
      c.executionCtx.waitUntil(
        deliverHandoff(
          c.env,
          { id: site.id, name: site.name },
          cfg,
          {
            question,
            answer: out.reply,
            session,
            origin: c.req.header('origin') || '',
            reason: 'handoff',
          },
          base,
        ),
      );
    }

    return c.json({ ...out, session });
  } catch (err) {
    const status = (err as { status?: number }).status ?? 500;
    const base = new URL(c.req.url).origin;
    c.executionCtx.waitUntil(
      deliverHandoff(
        c.env,
        { id: site.id, name: site.name },
        cfg,
        {
          question,
          answer: (err as Error).message,
          session,
          origin: c.req.header('origin') || '',
          reason: 'error',
        },
        base,
      ),
    );
    return c.json({ error: (err as Error).message }, status as 400);
  }
}

export default pub;