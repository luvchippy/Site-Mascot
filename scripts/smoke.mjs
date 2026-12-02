/**
 * End-to-end smoke test against a running Worker (default http://127.0.0.1:8787).
 * Requires a local .dev.vars with ADMIN_PASSWORD and NOCLERK_MOCK=1.
 *
 *   npm run dev            # terminal 1
 *   npm run db:local       # once, first run
 *   npm run smoke          # terminal 2
 */
import http from 'node:http';

const BASE = process.env.NOCLERK_URL || 'http://127.0.0.1:8787';
const PASS = process.env.ADMIN_PASSWORD || 'dev';

let cookie = '';
let failed = 0;

function ok(name, cond, extra) {
  const mark = cond ? '\u001b[32m✓\u001b[0m' : '\u001b[31m✗\u001b[0m';
  console.log(`${mark} ${name}${cond || !extra ? '' : ` → ${JSON.stringify(extra)}`}`);
  if (!cond) failed++;
}

async function call(path, init = {}) {
  const headers = { 'content-type': 'application/json', ...(init.headers || {}) };
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, { ...init, headers });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

async function main() {
  const health = await call('/v1/health');
  ok('health endpoint', health.status === 200 && health.data.name === 'noclerk', health.data);

  const unauth = await call('/api/sites');
  ok('admin api is closed without a session', unauth.status === 401, unauth.data);

  const bad = await call('/api/login', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'nope' }) });
  ok('wrong password rejected', bad.status === 401, bad.data);

  const login = await call('/api/login', {
    method: 'POST',
    body: JSON.stringify({ username: process.env.ADMIN_USER || 'admin', password: PASS }),
  });
  ok('login succeeds', login.status === 200, login.data);

  const created = await call('/api/sites', { method: 'POST', body: JSON.stringify({ name: 'Smoke site', origin: '' }) });
  ok('create site', created.status === 200 && !!created.data.site?.public_key, created.data);
  const site = created.data.site;

  const doc = await call(`/api/sites/${site.id}/docs/text`, {
    method: 'POST',
    body: JSON.stringify({
      title: 'Shipping',
      body: 'We ship to Canada in 3 to 5 business days with tracking. Returns are accepted within 30 days when the item is unused.',
    }),
  });
  ok('index text → chunks', doc.status === 200 && doc.data.doc?.chunks > 0, doc.data);

  const faq = await call(`/api/sites/${site.id}/faqs`, {
    method: 'PUT',
    body: JSON.stringify({ items: [{ q: 'Do you ship to Canada?', a: 'Yes, 3–5 business days, tracked.' }] }),
  });
  ok('save faq', faq.status === 200 && faq.data.faqs.length === 1, faq.data);

  const chat = await call('/v1/chat', {
    method: 'POST',
    body: JSON.stringify({
      key: site.public_key,
      messages: [{ role: 'user', content: 'Do you ship to Canada and how long does it take?' }],
    }),
  });
  ok('chat answers', chat.status === 200 && typeof chat.data.reply === 'string' && chat.data.reply.length > 0, chat.data);
  ok('sources are returned', Array.isArray(chat.data.sources), chat.data.sources);

  const embed = await fetch(`${BASE}/e/${site.public_key}.js`);
  const js = await embed.text();
  ok('embed script injects config', embed.status === 200 && js.includes('__NOCLERK__') && js.includes(site.public_key), {
    status: embed.status,
    head: js.slice(0, 60),
  });

  const keyRes = await call(`/api/sites/${site.id}/keys`, { method: 'POST', body: JSON.stringify({ name: 'smoke' }) });
  ok('create api key', keyRes.status === 200 && String(keyRes.data.key).startsWith('nc_'), keyRes.data);

  const patch = await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: 'Smoke site',
      origin: 'https://allowed.test',
      config: { brand: { name: 'Clerk', accent: '#123456', avatar: '🛎️', theme: 'dark' } },
    }),
  });
  ok('patch config is merged, not replaced', patch.status === 200 && patch.data.site.config.brand.accent === '#123456' && patch.data.site.config.model.maxTokens > 0, patch.data.site?.config?.brand);

  const blocked = await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://evil.test' },
    body: JSON.stringify({ key: site.public_key, messages: [{ role: 'user', content: 'hello' }] }),
  });
  ok('origin allow-list blocks a foreign site', blocked.status === 403, blocked.data);

  const allowed = await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://allowed.test' },
    body: JSON.stringify({ key: site.public_key, messages: [{ role: 'user', content: 'What is your return window?' }] }),
  });
  ok('origin allow-list accepts the configured site', allowed.status === 200 && !!allowed.data.reply, allowed.data);

  // ---- hand-off notifications: a local HTTP server stands in for Telegram/Slack
  const received = [];
  const hook = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        received.push(JSON.parse(body));
      } catch {
        received.push({ raw: body });
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{"ok":true}');
    });
  });
  await new Promise((r) => hook.listen(8788, '127.0.0.1', r));

  await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      config: {
        notify: {
          enabled: true,
          onHandoff: true,
          onError: false,
          webhook: 'http://127.0.0.1:8788/hook',
          telegramToken: '',
          telegramChat: '',
          emailTo: '',
          emailFrom: '',
          resendKey: '',
          windowMinutes: 10,
        },
      },
    }),
  });

  await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://allowed.test' },
    body: JSON.stringify({
      key: site.public_key,
      session: 'sess_notify_1',
      messages: [{ role: 'user', content: 'I want to talk to a human about a refund' }],
    }),
  });

  await new Promise((r) => setTimeout(r, 700));
  ok('hand-off pings the webhook', received.length === 1 && String(received[0].text).includes('refund'), received[0]?.text?.slice(0, 80));
  ok('webhook payload is Discord-compatible too', typeof received[0]?.content === 'string', Object.keys(received[0] || {}));

  await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://allowed.test' },
    body: JSON.stringify({
      key: site.public_key,
      session: 'sess_notify_1',
      messages: [{ role: 'user', content: 'still want a human' }],
    }),
  });
  await new Promise((r) => setTimeout(r, 700));
  ok('cooldown stops a second ping in the same conversation', received.length === 1, received.length);

  hook.close();

  const viaKey = await call('/v1/chat', {
    method: 'POST',
    headers: { authorization: `Bearer ${keyRes.data.key}` },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'What is your return window?' }] }),
  });
  ok('chat via api key', viaKey.status === 200 && !!viaKey.data.reply, viaKey.data);

  const cleanup = await call(`/api/sites/${site.id}`, { method: 'DELETE' });
  ok('delete site', cleanup.status === 200, cleanup.data);

  console.log(failed ? `\n\u001b[31m${failed} check(s) failed\u001b[0m` : '\n\u001b[32mall checks passed\u001b[0m');
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});