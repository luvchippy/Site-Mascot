const BASE = 'http://127.0.0.1:8787';
let cookie = '';
async function call(path, init = {}) {
  const headers = { 'content-type': 'application/json', ...(init.headers || {}) };
  if (cookie) headers.cookie = cookie;
  const res = await fetch(BASE + path, { ...init, headers });
  const sc = res.headers.get('set-cookie');
  if (sc) cookie = sc.split(';')[0];
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : {} };
}

await call('/api/login', { method: 'POST', body: JSON.stringify({ username: 'admin', password: 'dev' }) });
const created = await call('/api/sites', { method: 'POST', body: JSON.stringify({ name: 'Debug', origin: '' }) });
const site = created.data.site;
console.log('site', site.id, site.public_key);

await call(`/api/sites/${site.id}/docs/text`, {
  method: 'POST',
  body: JSON.stringify({
    title: 'Shipping',
    body: 'We ship to Canada in 3 to 5 business days with tracking. Returns are accepted within 30 days when the item is unused.',
  }),
});

for (const q of ['What is your return window?', 'Do you ship to Canada?', 'return window']) {
  const res = await call('/v1/chat', {
    method: 'POST',
    body: JSON.stringify({ key: site.public_key, messages: [{ role: 'user', content: q }] }),
  });
  console.log('\nQ:', q);
  console.log('  handoff:', res.data.handoff, ' sources:', JSON.stringify(res.data.sources));
  console.log('  reply:', String(res.data.reply || res.data.error).slice(0, 90));
}

console.log('\nSITE_ID_FOR_INSPECTION', site.id);