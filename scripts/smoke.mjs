/**
 * End-to-end smoke test against a running Worker (default http://127.0.0.1:8787).
 *
 * 对运行中的 Worker 跑一遍端到端冒烟测试（默认 http://127.0.0.1:8787）。
 *
 *   npm run dev        # terminal 1 (uses wrangler.dev.jsonc, mocked model)
 *   npm run dev        # 第一个终端（读 wrangler.dev.jsonc，模型走 mock）
 *   npm run db:local   # once
 *   npm run db:local   # 建库建表，跑一次即可
 *   npm run smoke      # terminal 2
 *   npm run smoke      # 第二个终端执行
 *
 * Test names and output stay ASCII on purpose, so the log reads the same in any
 * terminal and any code page; only these comments are bilingual.
 *
 * 测试名和输出故意保持纯 ASCII：这样不管终端和代码页是什么，日志都不会乱码；
 * 中英双语的只有注释。
 */
import http from 'node:http';

const BASE = process.env.SITEMASCOT_URL || 'http://127.0.0.1:8787';
const PASS = process.env.ADMIN_PASSWORD || 'dev';

let cookie = '';
let failed = 0;

function ok(name, cond, extra) {
  const mark = cond ? '\u001b[32m[ok]\u001b[0m  ' : '\u001b[31m[FAIL]\u001b[0m';
  console.log(`${mark} ${name}${cond || !extra ? '' : ` -> ${JSON.stringify(extra)}`}`);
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
    data = { raw: text.slice(0, 200) };
  }
  return { status: res.status, data };
}

async function main() {
  const health = await call('/v1/health');
  ok('health endpoint', health.status === 200 && health.data.name === 'Site-Mascot', health.data);
  ok('health reports the database binding', health.data.database === true, health.data.database);

  const setup = await call('/api/setup');
  ok(
    'public setup self-check reports a ready console',
    setup.status === 200 && setup.data.ready === true && setup.data.schema === true,
    setup.data,
  );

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
  ok('index text -> chunks', doc.status === 200 && doc.data.doc?.chunks > 0, doc.data);

  const faq = await call(`/api/sites/${site.id}/faqs`, {
    method: 'PUT',
    body: JSON.stringify({ items: [{ q: 'Do you ship to Canada?', a: 'Yes, 3-5 business days, tracked.' }] }),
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

  const fuzzy = await call('/v1/chat', {
    method: 'POST',
    body: JSON.stringify({
      key: site.public_key,
      messages: [{ role: 'user', content: 'What is your return window?' }],
    }),
  });
  ok('plural/singular reach the same page', fuzzy.status === 200 && fuzzy.data.handoff === false, fuzzy.data.handoff);

  const embed = await fetch(`${BASE}/e/${site.public_key}.js`);
  const js = await embed.text();
  ok('embed script injects config', embed.status === 200 && js.includes('__SITEMASCOT__') && js.includes(site.public_key), {
    status: embed.status,
  });

  // ---- 0.3.2 language defaults + widget chrome
  // ---- 0.3.2 默认中文 + 挂件界面文案与层级修复
  const bundle0 = await call(`/api/sites/${site.id}`);
  ok(
    'new mascot defaults to Simplified Chinese',
    bundle0.status === 200 && bundle0.data.site?.config?.prompt?.language === 'zh',
    bundle0.data.site?.config?.prompt?.language,
  );
  ok(
    'new mascot defaults to Chinese dialog text',
    bundle0.data.site?.config?.panel?.title === '有什么可以帮你的？' &&
      bundle0.data.site?.config?.prompt?.fallback === '我在已知的页面里没有找到相关内容。可以给站长留言，他会尽快回复你。',
    bundle0.data.site?.config?.panel?.title,
  );
  ok(
    'embed script ships the Chinese dialog strings',
    js.includes('有什么可以帮你的？') &&
      js.includes('由 <b>Site-Mascot</b> 提供 · 只根据本站内容回答') &&
      js.includes('输入你的问题…'),
    js.length,
  );
  ok(
    'embed widget keeps a gap from the page edge and stacks above page content',
    js.includes('var edge = 16;') && js.includes('z-index:2147483000') && js.includes('pointer-events:auto'),
    js.length,
  );

  // ---- 0.3.3 default text follows the dialog language / 默认文案跟随对话框语言
  const patchEn = await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ config: { prompt: { language: 'en' } } }),
  });
  ok(
    'switching dialog language to English shows English default texts',
    patchEn.status === 200 &&
      patchEn.data.site?.config?.prompt?.language === 'en' &&
      patchEn.data.site?.config?.panel?.title === 'Ask us anything' &&
      patchEn.data.site?.config?.prompt?.fallback.startsWith('I could not find that in the pages I know about'),
    patchEn.data.site?.config?.panel?.title,
  );
  const patchCustom = await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ config: { panel: { greeting: 'Custom greeting stays' }, prompt: { language: 'zh' } } }),
  });
  ok(
    'switching back to Chinese shows Chinese defaults but keeps custom text',
    patchCustom.status === 200 &&
      patchCustom.data.site?.config?.panel?.title === '有什么可以帮你的？' &&
      patchCustom.data.site?.config?.panel?.greeting === 'Custom greeting stays' &&
      patchCustom.data.site?.config?.prompt?.fallback.includes('我在已知的页面里没有找到相关内容'),
    patchCustom.data.site?.config?.panel?.greeting,
  );
  // Reset the custom greeting to the Chinese default.
  // 把自定义欢迎语恢复成中文默认值。
  await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ config: { panel: { greeting: '' } } }),
  });

  // Built console bundle (served from public/app by the Worker): presets must not
  // offer OpenAI / Dots any more, and the RAG controls must be present.
  // 控制台构建产物（Worker 从 public/app 提供）：预设里不再有 OpenAI / Dots，且包含向量检索控件。
  const adminHtml = await (await fetch(`${BASE}/app/`)).text();
  const adminAsset = (adminHtml.match(/\/app\/assets\/index-[A-Za-z0-9_-]+\.js/) || [])[0];
  const adminJs = adminAsset ? await (await fetch(`${BASE}${adminAsset}`)).text() : '';
  ok(
    'console presets exclude OpenAI and Dots and include the RAG controls',
    !!adminAsset &&
      !adminJs.includes('Dots (dots3-note-prev)') &&
      !adminJs.includes('https://platform.openai.com/api-keys') &&
      !adminJs.includes('note3-prev-api.askdiandian.com') &&
      adminJs.includes('Cloudflare Workers AI') &&
      adminJs.includes('Semantic search (RAG)') &&
      adminJs.includes('Test embedding model'),
    {
      adminAsset,
      len: adminJs.length,
      hasOpenAIUrl: adminJs.includes('https://platform.openai.com/api-keys'),
      hasDotsUrl: adminJs.includes('note3-prev-api.askdiandian.com'),
    },
  );

  const missing = await fetch(`${BASE}/e/pk_does_not_exist.js`);
  ok('unknown widget key returns 404', missing.status === 404, missing.status);

  const keyRes = await call(`/api/sites/${site.id}/keys`, { method: 'POST', body: JSON.stringify({ name: 'smoke' }) });
  ok('create api key', keyRes.status === 200 && String(keyRes.data.key).startsWith('sm_'), keyRes.data);

  // Start the receiver on an ephemeral port first: it must be listening before
  // the site is pointed at it, and a fixed port would collide with `wrangler dev`.
  // 先在随机空闲端口起接收端：必须先监听再写进站点配置，固定端口还会和
  // `wrangler dev` 抢端口。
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
  await new Promise((r) => hook.listen(0, '127.0.0.1', r));
  const hookPort = hook.address().port;
  const patched = await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      config: {
        notify: {
          enabled: true,
          onHandoff: true,
          onError: false,
          webhook: `http://127.0.0.1:${hookPort}/hook`,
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
  ok('patch config is merged, not replaced', patched.status === 200 && !!patched.data.site?.config?.brand, patched.data.site?.config?.brand);

  // ---- providers
  // ---- 共享的模型提供商：创建、列表脱敏、分配、连通性测试
  const prov = await call('/api/providers', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Smoke provider',
      kind: 'openai',
      baseUrl: 'https://api.example.test/v1',
      apiKey: 'test-key',
      model: 'glm-4-flash',
    }),
  });
  ok('create provider', prov.status === 200 && !!prov.data.provider?.id, prov.data);
  const providerId = prov.data.provider?.id;

  const provList = await call('/api/providers');
  ok(
    'provider list never returns the raw key',
    provList.status === 200 && provList.data.providers.every((p) => !p.api_key || /[*\u2022]/.test(p.api_key)),
    provList.data.providers?.[0],
  );

  const assigned = await call(`/api/sites/${site.id}`, { method: 'PATCH', body: JSON.stringify({ providerId }) });
  ok('assign provider to mascot', assigned.status === 200 && assigned.data.site.provider_id === providerId, assigned.data.site?.provider_id);

  const provTest = await call(`/api/providers/${providerId}/test`, { method: 'POST', body: '{}' });
  ok('provider test bench answers', provTest.status === 200 && provTest.data.ok === true, provTest.data);

  // ---- 0.3.1 provider routing / temperature / model discovery
  // ---- 0.3.1 提供商路由 / 温度开关 / 获取模型
  ok(
    'provider defaults to temperature off and empty routing paths',
    prov.data.provider?.temperature_enabled === false &&
      prov.data.provider?.route_path === '' &&
      prov.data.provider?.models_path === '',
    prov.data.provider && {
      temperature_enabled: prov.data.provider.temperature_enabled,
      route_path: prov.data.provider.route_path,
      models_path: prov.data.provider.models_path,
    },
  );
  const provRouting = await call(`/api/providers/${providerId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      temperatureEnabled: true,
      temperature: 0.6,
      routePath: '/custom/chat',
      modelsPath: '/custom/models',
    }),
  });
  ok(
    'provider routing, temperature flag and model list path are stored',
    provRouting.status === 200 &&
      provRouting.data.provider?.temperature_enabled === true &&
      provRouting.data.provider?.temperature === 0.6 &&
      provRouting.data.provider?.route_path === '/custom/chat' &&
      provRouting.data.provider?.models_path === '/custom/models',
    provRouting.data.provider,
  );
  // Reset back so later chat checks use the defaults.
  // 改回默认，后面的对话检查用默认参数。
  await call(`/api/providers/${providerId}`, {
    method: 'PATCH',
    body: JSON.stringify({ temperatureEnabled: false, routePath: '', modelsPath: '' }),
  });

  // A tiny fake "model list" endpoint on the loopback interface.
  // 在回环地址起一个假的「模型列表」端点。
  const modelList = [
    { id: 'acme-chat-1' },
    { id: 'acme-chat-2' },
    { id: 'acme-vision' },
  ];
  let lastModelHeaders = {};
  const modelServer = http.createServer((req, res) => {
    lastModelHeaders = req.headers;
    const ok =
      req.url === '/v1/models' &&
      ((req.headers.authorization || '').includes('Bearer test-key') || req.headers['api-key'] === 'dots-key');
    res.writeHead(ok ? 200 : 404, { 'content-type': 'application/json' });
    res.end(JSON.stringify(ok ? { object: 'list', data: modelList } : { error: 'not found' }));
  });
  await new Promise((r) => modelServer.listen(0, '127.0.0.1', r));
  const modelPort = modelServer.address().port;
  const discovered = await call('/api/providers/models', {
    method: 'POST',
    body: JSON.stringify({ baseUrl: `http://127.0.0.1:${modelPort}`, apiKey: 'test-key' }),
  });
  ok(
    'fetch models reads GET /v1/models with the provider key',
    discovered.status === 200 &&
      discovered.data.models.length === 3 &&
      discovered.data.models.includes('acme-chat-1') &&
      discovered.data.models.includes('acme-vision'),
    discovered.data,
  );
  const discoveredVersionBase = await call('/api/providers/models', {
    method: 'POST',
    body: JSON.stringify({ baseUrl: `http://127.0.0.1:${modelPort}/v1`, apiKey: 'test-key' }),
  });
  ok(
    'base URL ending in /v1 uses /models',
    discoveredVersionBase.status === 200 && discoveredVersionBase.data.models.length === 3,
    discoveredVersionBase.data,
  );
  const discoveredCustom = await call('/api/providers/models', {
    method: 'POST',
    body: JSON.stringify({ baseUrl: `http://127.0.0.1:${modelPort}`, apiKey: 'test-key', modelsPath: '/v1/models' }),
  });
  ok(
    'explicit models path wins',
    discoveredCustom.status === 200 && discoveredCustom.data.models.length === 3,
    discoveredCustom.data,
  );
  const discoveredBadKey = await call('/api/providers/models', {
    method: 'POST',
    body: JSON.stringify({ baseUrl: `http://127.0.0.1:${modelPort}`, apiKey: 'wrong-key' }),
  });
  ok(
    'fetch models reports a non-200 endpoint',
    discoveredBadKey.status === 400 && typeof discoveredBadKey.data.error === 'string',
    discoveredBadKey.data,
  );
  const discoveredCustomHeader = await call('/api/providers/models', {
    method: 'POST',
    body: JSON.stringify({
      baseUrl: `http://127.0.0.1:${modelPort}`,
      apiKey: 'dots-key',
      kind: 'openai',
      authHeader: 'api-key',
    }),
  });
  ok(
    'fetch models sends the key in the custom auth header instead of Authorization',
    discoveredCustomHeader.status === 200 &&
      discoveredCustomHeader.data.models.length === 3 &&
      lastModelHeaders['api-key'] === 'dots-key' &&
      !lastModelHeaders.authorization,
    lastModelHeaders,
  );
  modelServer.close();

  // ---- 0.3.3 provider auth header + Workers AI model catalogue
  // ---- 0.3.3 提供商鉴权请求头 + Workers AI 模型清单
  const provAuth = await call('/api/providers', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Dots-like provider',
      kind: 'openai',
      baseUrl: 'https://note3-prev-api.askdiandian.com/v1',
      apiKey: 'ak_test',
      model: 'dots3-note-prev',
      authHeader: 'api-key',
      caps: ['text', 'image'],
    }),
  });
  ok(
    'provider stores a custom auth header',
    provAuth.status === 200 && provAuth.data.provider?.auth_header === 'api-key',
    provAuth.data.provider,
  );
  const provAuthPatch = await call(`/api/providers/${provAuth.data.provider?.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ authHeader: '' }),
  });
  ok(
    'provider auth header can be cleared',
    provAuthPatch.status === 200 && provAuthPatch.data.provider?.auth_header === '',
    provAuthPatch.data.provider?.auth_header,
  );
  const provAuthBad = await call('/api/providers', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Bad header',
      kind: 'openai',
      baseUrl: 'https://api.example.test/v1',
      apiKey: 'test-key',
      model: 'm',
      authHeader: 'bad header: x',
    }),
  });
  ok(
    'invalid auth header characters are dropped',
    provAuthBad.status === 200 && provAuthBad.data.provider?.auth_header === '',
    provAuthBad.data.provider?.auth_header,
  );

  const workersAiModels = await call('/api/providers/models', {
    method: 'POST',
    body: JSON.stringify({ kind: 'workers-ai' }),
  });
  ok(
    'Workers AI returns a built-in model list without a base URL',
    workersAiModels.status === 200 &&
      workersAiModels.data.url === 'workers-ai' &&
      Array.isArray(workersAiModels.data.models) &&
      workersAiModels.data.models.includes('@cf/zai-org/glm-4.7-flash') &&
      workersAiModels.data.models.length > 5,
    workersAiModels.data.models?.slice(0, 3),
  );

  // ---- 0.3.3/0.3.4 embeddings (RAG): default Workers AI, custom OpenAI-compatible backend, hybrid search
  // ---- 0.3.3/0.3.4 向量检索：默认 Workers AI、自定义 OpenAI 兼容后端、混合检索
  const embeddingsStatus = await call(`/api/sites/${site.id}/embeddings`);
  ok(
    'embeddings defaults to Workers AI bge-m3 and reports unavailable in mock mode',
    embeddingsStatus.status === 200 &&
      embeddingsStatus.data.mode === 'workers-ai' &&
      embeddingsStatus.data.key === '@cf/baai/bge-m3' &&
      embeddingsStatus.data.model === '@cf/baai/bge-m3' &&
      embeddingsStatus.data.available === false &&
      embeddingsStatus.data.hasKey === false &&
      embeddingsStatus.data.total >= 1 &&
      embeddingsStatus.data.embedded === 0,
    embeddingsStatus.data,
  );
  const embeddingsBuildMock = await call(`/api/sites/${site.id}/embeddings`, { method: 'POST', body: '{}' });
  ok(
    'embeddings build reports unavailable in mock mode',
    embeddingsBuildMock.status === 400 && typeof embeddingsBuildMock.data.error === 'string',
    embeddingsBuildMock.data,
  );

  // A tiny OpenAI-compatible /v1/embeddings server on the loopback interface.
  // 在回环地址起一个假的 OpenAI 兼容 /v1/embeddings 服务。
  const embedVocab = {
    ship: 0,
    canada: 0,
    '枫叶': 0,
    '加拿大': 0,
    '配送': 0,
    return: 1,
    returns: 1,
    refund: 1,
    '退货': 1,
    '退款': 1,
  };
  let lastEmbedHeaders = {};
  const embedServer = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      lastEmbedHeaders = req.headers;
      let body = {};
      try {
        body = JSON.parse(raw);
      } catch {}
      const inputs = Array.isArray(body.input) ? body.input : [body.input];
      const data = inputs.map((text, index) => {
        const lower = String(text || '').toLowerCase();
        const vec = [0, 0, 0];
        for (const [word, dim] of Object.entries(embedVocab)) if (lower.includes(word)) vec[dim] += 1;
        return { object: 'embedding', index, embedding: vec };
      });
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ object: 'list', model: body.model, data }));
    });
  });
  await new Promise((r) => embedServer.listen(0, '127.0.0.1', r));
  const embedPort = embedServer.address().port;

  const saveEmbed = await call(`/api/sites/${site.id}/embeddings`, {
    method: 'PUT',
    body: JSON.stringify({
      mode: 'custom',
      model: 'smoke-embed',
      baseUrl: `http://127.0.0.1:${embedPort}/v1`,
      apiKey: 'embed-secret',
      authHeader: '',
      path: '',
    }),
  });
  ok(
    'custom embedding backend is saved with a custom key and never returned',
    saveEmbed.status === 200 &&
      saveEmbed.data.mode === 'custom' &&
      saveEmbed.data.key === 'custom:smoke-embed' &&
      saveEmbed.data.baseUrl === `http://127.0.0.1:${embedPort}/v1` &&
      saveEmbed.data.hasKey === true &&
      !('apiKey' in saveEmbed.data) &&
      !JSON.stringify(saveEmbed.data).includes('embed-secret'),
    saveEmbed.data,
  );
  const embedTest = await call(`/api/sites/${site.id}/embeddings/test`, { method: 'POST', body: '{}' });
  ok(
    'embedding test calls the custom endpoint with Authorization: Bearer and returns dims',
    embedTest.status === 200 &&
      embedTest.data.ok === true &&
      embedTest.data.dims === 3 &&
      lastEmbedHeaders.authorization === 'Bearer embed-secret',
    embedTest.data,
  );
  const embedBuild = await call(`/api/sites/${site.id}/embeddings`, { method: 'POST', body: '{}' });
  ok(
    'embeddings build fills vectors for all chunks with a custom backend',
    embedBuild.status === 200 &&
      embedBuild.data.available === true &&
      embedBuild.data.embedded === embedBuild.data.total &&
      embedBuild.data.embedded >= 1,
    embedBuild.data,
  );
  const embedSearch = await call(`/api/sites/${site.id}/embeddings/search`, {
    method: 'POST',
    body: JSON.stringify({ query: '枫叶之国' }),
  });
  ok(
    'semantic search matches a Chinese question to the English chunk with no shared keywords',
    embedSearch.status === 200 &&
      embedSearch.data.hits.length >= 1 &&
      embedSearch.data.hits[0].title === 'Shipping' &&
      embedSearch.data.hits[0].vector >= 0.6,
    embedSearch.data.hits?.slice(0, 2),
  );
  const embedChat = await call('/v1/chat', {
    method: 'POST',
    body: JSON.stringify({ key: site.public_key, messages: [{ role: 'user', content: '枫叶之国' }] }),
  });
  ok(
    'chat uses the vector retrieval when keywords do not match',
    embedChat.status === 200 &&
      embedChat.data.handoff === false &&
      Array.isArray(embedChat.data.sources) &&
      embedChat.data.sources.some((s) => s.title === 'Shipping') &&
      String(embedChat.data.reply).includes('Canada'),
    embedChat.data.reply?.slice(0, 120),
  );
  const addTextWithEmbed = await call(`/api/sites/${site.id}/docs/text`, {
    method: 'POST',
    body: JSON.stringify({ title: 'Refund', body: 'Refund policy: returns and refunds are processed within 3 business days.' }),
  });
  ok(
    'newly added text is embedded automatically with the custom backend',
    addTextWithEmbed.status === 200 && addTextWithEmbed.data.doc?.embedded === 1,
    addTextWithEmbed.data.doc,
  );
  const saveEmbedHeader = await call(`/api/sites/${site.id}/embeddings`, {
    method: 'PUT',
    body: JSON.stringify({ mode: 'custom', model: 'smoke-embed', baseUrl: `http://127.0.0.1:${embedPort}/v1`, apiKey: '', authHeader: 'api-key' }),
  });
  const embedTestHeader = await call(`/api/sites/${site.id}/embeddings/test`, { method: 'POST', body: '{}' });
  ok(
    'empty apiKey keeps the stored one and custom auth header replaces Authorization',
    saveEmbedHeader.status === 200 &&
      saveEmbedHeader.data.hasKey === true &&
      embedTestHeader.status === 200 &&
      lastEmbedHeaders['api-key'] === 'embed-secret' &&
      !lastEmbedHeaders.authorization,
    { save: saveEmbedHeader.data, headers: lastEmbedHeaders },
  );
  embedServer.close();

  const patched2 = await call(`/api/sites/${site.id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      origin: 'https://allowed.test',
      config: { brand: { name: 'Clerk', accent: '#123456', avatar: '\u{1F380}', theme: 'dark' } },
    }),
  });
  ok(
    'partial config still merges group by group',
    patched2.status === 200 && patched2.data.site.config.brand.accent === '#123456' && patched2.data.site.config.model.maxTokens > 0,
    patched2.data.site?.config?.brand,
  );

  // ---- origin allow-list
  // ---- Origin 白名单：外站要挡住，配置过的站要放行
  const blocked = await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://evil.test' },
    body: JSON.stringify({ key: site.public_key, messages: [{ role: 'user', content: 'hello' }] }),
  });
  ok('origin allow-list blocks a foreign site', blocked.status === 403, blocked.data);

  const allowed = await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://allowed.test' },
    body: JSON.stringify({ key: site.public_key, messages: [{ role: 'user', content: 'Do you ship to Canada?' }] }),
  });
  ok('origin allow-list accepts the configured site', allowed.status === 200 && !!allowed.data.reply, allowed.data);

  // ---- hand-off notifications against a local receiver
  // ---- 转人工提醒：起一个本地小服务器当接收端，验证能收到、且冷却生效

  const firstPing = await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://allowed.test' },
    body: JSON.stringify({
      key: site.public_key,
      session: 'sess_notify_1',
      messages: [{ role: 'user', content: 'I want to talk to a human about a refund' }],
    }),
  });
  ok('hand-off answer flags handoff', firstPing.status === 200 && firstPing.data.handoff === true, firstPing.data.handoff);

  await new Promise((r) => setTimeout(r, 1200));
  ok('hand-off pings the webhook', received.length === 1 && String(received[0]?.text).includes('refund'), {
    n: received.length,
    q: received.map((r) => String(r.question).slice(0, 40)),
  });
  ok('webhook payload is Slack and Discord friendly', typeof received[0]?.text === 'string' && typeof received[0]?.content === 'string', Object.keys(received[0] || {}));

  await call('/v1/chat', {
    method: 'POST',
    headers: { origin: 'https://allowed.test' },
    body: JSON.stringify({
      key: site.public_key,
      session: 'sess_notify_1',
      messages: [{ role: 'user', content: 'still want a human' }],
    }),
  });
  await new Promise((r) => setTimeout(r, 1200));
  ok('cooldown stops a second ping in the same conversation', received.length === 1, received.length);

  hook.close();

  // ---- api key path
  // ---- 服务端 API key 通道（不带 widget key，只带 Bearer）
  const viaKey = await call('/v1/chat', {
    method: 'POST',
    headers: { authorization: `Bearer ${keyRes.data.key}` },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'What is your return window?' }] }),
  });
  ok('chat via api key', viaKey.status === 200 && !!viaKey.data.reply, viaKey.data);

  // ---- 0.3 insights: model usage + important visitor questions
  // ---- 0.3 洞察：模型用量 + 重要访客问题
  const usage = await call(`/api/sites/${site.id}/usage?days=14`);
  ok(
    'model usage records every answered call with token totals',
    usage.status === 200 && usage.data.totals?.calls >= 1 && usage.data.totals?.totalTokens > 0,
    usage.data.totals,
  );
  ok(
    'model usage breaks down by model and provider',
    Array.isArray(usage.data.byModel) && usage.data.byModel.length >= 1 && Array.isArray(usage.data.byProvider) && usage.data.byProvider.length >= 1,
    { byModel: usage.data.byModel?.length, byProvider: usage.data.byProvider?.length },
  );
  ok(
    'model usage has a daily series',
    Array.isArray(usage.data.daily) && usage.data.daily.length >= 1,
    usage.data.daily,
  );

  const qs = await call(`/api/sites/${site.id}/questions`);
  ok(
    'unanswered / hand-off questions are captured',
    qs.status === 200 && Array.isArray(qs.data.questions) && qs.data.questions.length >= 1,
    qs.data.questions?.length,
  );
  const firstQ = qs.data.questions?.[0];
  ok(
    'captured question carries text and a reason',
    !!firstQ && typeof firstQ.text === 'string' && firstQ.text.length > 0 && ['fallback', 'handoff'].includes(firstQ.source),
    firstQ && { text: firstQ.text, source: firstQ.source, handoff: firstQ.handoff },
  );
  const starred = await call(`/api/sites/${site.id}/questions/${firstQ?.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ starred: true }),
  });
  ok('question can be starred', starred.status === 200 && starred.data.question?.starred === 1, starred.data);
  const resolved = await call(`/api/sites/${site.id}/questions/${firstQ?.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ resolved: true }),
  });
  ok('question can be resolved', resolved.status === 200 && resolved.data.question?.resolved === 1, resolved.data);
  const qOpen = await call(`/api/sites/${site.id}/questions?status=open`);
  ok('resolved question drops out of the open filter', qOpen.status === 200 && qOpen.data.questions.every((q) => q.resolved === 0), qOpen.data.questions?.length);
  const delQ = await call(`/api/sites/${site.id}/questions/${firstQ?.id}`, { method: 'DELETE' });
  ok('question can be deleted', delQ.status === 200 && delQ.data.ok === true, delQ.data);

  const wsUsage = await call('/api/usage');
  ok(
    'workspace usage aggregates across sites',
    wsUsage.status === 200 && wsUsage.data.totals?.calls >= 1 && Array.isArray(wsUsage.data.sites),
    wsUsage.data.totals,
  );
  const wsQuestions = await call('/api/questions');
  ok('cross-site question feed answers', wsQuestions.status === 200 && Array.isArray(wsQuestions.data.questions), wsQuestions.data);

  // ---- 0.3 visitor log (/api/sites/:id/conversations)
  // ---- 0.3 访客记录
  const convs = await call(`/api/sites/${site.id}/conversations`);
  ok(
    'visitor log lists conversations with message counts',
    convs.status === 200 && Array.isArray(convs.data.conversations) && convs.data.conversations.length >= 1 && convs.data.conversations.every((c) => c.messages >= 1),
    convs.data.conversations?.length,
  );
  const firstConv = convs.data.conversations?.[0];
  ok(
    'conversation summary carries the last question',
    !!firstConv && typeof firstConv.lastQuestion === 'string' && firstConv.lastQuestion.length > 0,
    firstConv && { session: firstConv.session, q: firstConv.lastQuestion, messages: firstConv.messages },
  );
  const transcript = await call(`/api/sites/${site.id}/conversations/${encodeURIComponent(firstConv?.session ?? '')}`);
  ok(
    'conversation transcript returns user and assistant turns in order',
    transcript.status === 200 &&
      Array.isArray(transcript.data.messages) &&
      transcript.data.messages.some((m) => m.role === 'user') &&
      transcript.data.messages.some((m) => m.role === 'assistant') &&
      transcript.data.messages.every((m, i, arr) => i === 0 || arr[i - 1].created_at <= m.created_at),
    transcript.data.messages?.length,
  );
  const searchConv = await call(`/api/sites/${site.id}/conversations?q=canada`);
  ok(
    'conversation search filters by question text',
    searchConv.status === 200 && Array.isArray(searchConv.data.conversations),
    searchConv.data.conversations?.length,
  );
  const delConv = await call(`/api/sites/${site.id}/conversations/${encodeURIComponent(firstConv?.session ?? '')}`, {
    method: 'DELETE',
  });
  ok('conversation can be deleted', delConv.status === 200 && delConv.data.ok === true, delConv.data);
  const afterDel = await call(`/api/sites/${site.id}/conversations`);
  ok(
    'deleted conversation disappears from the log',
    afterDel.status === 200 && !afterDel.data.conversations.some((c) => c.session === firstConv?.session),
    afterDel.data.conversations?.length,
  );

  const usageBeforeCleanup = await call('/api/usage');
  const callsBeforeCleanup = usageBeforeCleanup.data.totals?.calls ?? 0;
  const cleanup = await call(`/api/sites/${site.id}`, { method: 'DELETE' });
  ok('delete site', cleanup.status === 200, cleanup.data);

  const usageAfterCleanup = await call('/api/usage');
  ok(
    'deleting a mascot also removes its usage rows',
    usageAfterCleanup.status === 200 && (usageAfterCleanup.data.totals?.calls ?? 0) < callsBeforeCleanup,
    { before: callsBeforeCleanup, after: usageAfterCleanup.data.totals?.calls },
  );

  const delProv = await call(`/api/providers/${providerId}`, { method: 'DELETE' });
  ok('delete provider', delProv.status === 200, delProv.data);

  console.log(failed ? `\n\u001b[31m${failed} check(s) failed\u001b[0m` : '\n\u001b[32mall checks passed\u001b[0m');
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});