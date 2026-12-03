import { Hono } from 'hono';
import type { Context } from 'hono';
import type { Env } from '../env';
import { publicConfig } from '../env';
import {
  bumpUsage,
  clearUploads,
  getProvider,
  getSite,
  getSiteByKey,
  getUpload,
  purgeUploads,
  saveMessage,
  saveUpload,
  siteByKeyHash,
  touchApiKey,
  type SiteRow,
} from '../db';
import { sha256, dayKey, newId } from '../id';
import { normalizeTurns } from '../prompt';
import { answer, configOf } from '../chat';
import type { ChatTurn } from '../prompt';
import { deliverHandoff } from '../notify';

const pub = new Hono<{ Bindings: Env }>();
type Ctx = Context<{ Bindings: Env }>;
const VERSION = '0.2.0';

function allowedOrigin(siteOrigin: string, reqOrigin: string | null): { ok: boolean; allow: string } {
  // A site row can hold a comma-separated allow-list. Empty list = testing mode
  // (accept whoever calls); a miss answers with the literal string "null" so the
  // browser blocks it instead of leaking the response.
  // 一条 site 记录里可以存逗号分隔的白名单。留空 = 测试模式（谁调都收）；
  // 不匹配时回字面量 "null"，让浏览器自己拦掉，而不是把响应漏出去。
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

/**
 * Largest image we accept, after base64 inflation. ~600 KB of image data fits in
 * one D1 row comfortably and is plenty for a screenshot.
 *
 * 接受的图片上限（base64 膨胀后）。约 600 KB 图片数据，一行 D1 装得下，
 * 对一张截图绰绰有余。
 */
const MAX_UPLOAD_BYTES = 600 * 1024;
const UPLOAD_TTL_MS = 30 * 60 * 1000;

const MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

pub.options('/v1/uploads', (c) => {
  c.header('access-control-allow-origin', c.req.header('origin') || '*');
  c.header('access-control-allow-headers', 'content-type, authorization');
  c.header('access-control-allow-methods', 'POST, OPTIONS');
  c.header('access-control-max-age', '86400');
  return c.body(null, 204);
});

/**
 * Store one image for one conversation. It is deleted when the conversation is
 * cleared, and swept after 30 minutes either way.
 *
 * 为一次会话存一张图。会话被清空时删掉，否则 30 分钟后也会被扫掉。
 */
pub.post('/v1/uploads', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    key?: string;
    session?: string;
    mime?: string;
    data?: string;
  };

  const site = body.key ? await getSiteByKey(c.env, String(body.key).replace(/\.js$/, '')) : null;
  if (!site) return c.json({ error: 'unknown site' }, 404);

  const { ok, allow } = allowedOrigin(site.origin, c.req.header('origin') ?? null);
  if (!ok) return c.json({ error: 'origin not allowed' }, 403);
  c.header('access-control-allow-origin', allow);

  // Images only make sense for a mascot whose model declares vision. No extra
  // switch to configure: assigning a vision provider is the switch.
  // 只有模型声明了视觉能力的站娘才收图。不需要额外开关：把模型换成视觉模型就是开关。
  const provider = site.provider_id ? await getProvider(c.env, site.provider_id) : null;
  const caps = (provider?.caps || 'text').split(',').map((s) => s.trim());
  if (!caps.includes('image')) {
    return c.json(
      {
        error: 'This mascot cannot look at pictures yet. In AI providers, pick a vision model and tick "Image input".',
        errorZh: '这位站娘还不能看图。到「AI 提供商」里换成支持视觉的模型，并勾上「图像」。',
      },
      403,
    );
  }

  const mime = String(body.mime || '');
  if (!MIME_EXT[mime]) {
    return c.json({ error: 'Only jpg, png, webp and gif images are accepted.' }, 400);
  }
  const data = String(body.data || '');
  if (!data) return c.json({ error: 'No image data.' }, 400);
  if (data.length > MAX_UPLOAD_BYTES) {
    return c.json({ error: 'That image is too large. Please use one under about 450 KB.' }, 413);
  }
  // Cheap sanity check: the payload has to be base64, not a data: URL or a path.
  if (!/^[A-Za-z0-9+/=]+$/.test(data.slice(0, 64))) {
    return c.json({ error: 'Image data must be base64 without the data: prefix.' }, 400);
  }

  const session = String(body.session || '').slice(0, 64) || newId('sess');
  await purgeUploads(c.env, site.id);

  const id = newId('up');
  const now = Date.now();
  await saveUpload(c.env, {
    id,
    site_id: site.id,
    session,
    mime,
    bytes: Math.round((data.length * 3) / 4),
    data,
    created_at: now,
    expires_at: now + UPLOAD_TTL_MS,
  });

  return c.json({ id, session, expiresAt: now + UPLOAD_TTL_MS });
});

/**
 * "The conversation is over - delete the pictures." Called by the widget when
 * the visitor closes the panel or starts a new chat.
 *
 * 「会话结束了——删掉图片。」挂件在访客关闭面板或新开会话时调用。
 */
pub.options('/v1/uploads/clear', (c) => {
  c.header('access-control-allow-origin', c.req.header('origin') || '*');
  c.header('access-control-allow-headers', 'content-type, authorization');
  c.header('access-control-allow-methods', 'POST, OPTIONS');
  c.header('access-control-max-age', '86400');
  return c.body(null, 204);
});

pub.post('/v1/uploads/clear', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as { key?: string; session?: string };
  const site = body.key ? await getSiteByKey(c.env, String(body.key).replace(/\.js$/, '')) : null;
  if (!site) return c.json({ error: 'unknown site' }, 404);
  const { ok, allow } = allowedOrigin(site.origin, c.req.header('origin') ?? null);
  if (!ok) return c.json({ error: 'origin not allowed' }, 403);
  c.header('access-control-allow-origin', allow);

  const session = String(body.session || '').slice(0, 64);
  if (session) await clearUploads(c.env, site.id, session);
  return c.json({ ok: true });
});

pub.options('/v1/chat', (c) => {
  // CORS preflight: the widget posts JSON with an Origin header, so it always
  // triggers this branch before the real call.
  // CORS 预检：挂件带 Origin 头 POST JSON，正式请求之前一定会先走到这里。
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

  // Two ways in: a `sm_…` server key (trusted, no Origin check) or the public
  // widget key from the page (Origin must be on the allow-list).
  // 两种进来方式：`sm_…` 服务端密钥（可信，不校验 Origin），
  // 或者页面里的公开 widget key（Origin 必须在白名单里）。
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

  // Counting is keyed by `mode:ip` so a widget visitor and a plugin call from the
  // same machine do not eat each other's daily quota.
  // 计数用 `mode:ip` 作键，这样同一台机器上的挂件访客和插件调用不会互相吃掉当日额度。
  const used = await bumpUsage(c.env, site.id, dayKey(), `${mode}:${ip}`);
  if (used > cfg.limits.perIpPerDay) {
    return c.json({ error: 'Daily limit reached for this visitor. Try again tomorrow or use the contact email.' }, 429);
  }

  const turns = normalizeTurns(messages, cfg.limits.maxInputChars);
  if (!turns.length) return c.json({ error: 'no messages' }, 400);

  // Attach the picture the widget uploaded earlier, if any. The reference lives
  // in the message list ("imageId"), the bytes stay in D1 until they expire.
  // 把挂件之前上传的图片接上：引用放在消息里（imageId），字节留在 D1 直到过期。
  await attachImages(c.env, site, turns, messages);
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

    // A reply costs money, so notifications are fired through waitUntil: the
    // visitor gets the answer immediately, the pings finish in the background.
    // 回答本身要花钱，所以提醒一律走 waitUntil：访客先拿到答案，提醒在后台发完。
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

/**
 * Resolve `imageId` references in the incoming message list into image bytes.
 * Only the newest user turn is allowed to carry one: replaying a gallery of
 * pictures through every request would be a cost bomb.
 *
 * 把请求消息里的 `imageId` 解析成图片字节。只有最新的用户轮次允许带图：
 * 每次请求都把一堆图片重放一遍，是烧钱的做法。
 */
async function attachImages(env: Env, site: SiteRow, turns: ChatTurn[], rawMessages: unknown): Promise<void> {
  if (!Array.isArray(rawMessages) || !turns.length) return;
  const lastRaw = rawMessages[rawMessages.length - 1] as Record<string, unknown> | undefined;
  const imageId = typeof lastRaw?.imageId === 'string' ? lastRaw.imageId : '';
  if (!imageId) return;
  const row = await getUpload(env, site.id, imageId);
  if (!row) return;
  turns[turns.length - 1].image = { mime: row.mime, data: row.data };
}
