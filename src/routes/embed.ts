import { Hono } from 'hono';
import type { Env } from '../env';
import { publicConfig } from '../env';
import { getProvider, getSiteByKey } from '../db';
import { configOf } from '../chat';

const embed = new Hono<{ Bindings: Env }>();

/**
 * `/e/<public_key>.js` returns the widget loader with the site config baked in.
 * One request, no second round-trip, still cacheable for two minutes.
 *
 * `/e/<public_key>.js` 返回内联了站点配置的挂件加载脚本。
 * 一次请求就够，不用再回一次；同时还能缓存两分钟。
 */
embed.get('/e/:file', async (c) => {
  const raw = c.req.param('file');
  const key = raw.replace(/\.js$/, '');
  const site = await getSiteByKey(c.env, key);

  if (!site) {
    return new Response('/* Site-Mascot: unknown site key */', {
      status: 404,
      headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-store' },
    });
  }

  const asset = await c.env.ASSETS.fetch(new URL('/embed.js', c.req.url).toString());
  const source = await asset.text();

  // The widget only offers the photo button when the assigned model declared
  // image support. Capabilities are not secret, so they ride along with the
  // public config. / 只有分配到的模型声明了图像能力，挂件才显示拍照按钮。能力不是
  // 秘密，跟公开配置一起下发即可。
  const provider = site.provider_id ? await getProvider(c.env, site.provider_id) : null;
  const caps = (provider?.caps || 'text').split(',').map((s) => s.trim());

  const bootstrap = `window.__SITEMASCOT__=${JSON.stringify({
    key: site.public_key,
    siteId: site.id,
    caps,
    config: publicConfig(configOf(site)),
  })};\n`;

  return new Response(bootstrap + source, {
    headers: {
      'content-type': 'application/javascript; charset=utf-8',
      'cache-control': 'public, max-age=120',
      'x-Site-Mascot-site': site.id,
    },
  });
});

/**
 * Live preview page used by the admin console (and handy for screenshots).
 * 控制台用的实时预览页，顺手也方便截屏。
 */
embed.get('/preview', async (c) => {
  const key = c.req.query('key') || '';
  const theme = c.req.query('theme') === 'dark' ? 'dark' : 'light';
  const site = key ? await getSiteByKey(c.env, key) : null;
  const name = site?.name || 'Your website';

  const html = `<!doctype html>
<html lang="en" data-preview-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${name.replace(/[<>&]/g, '')} · preview</title>
<style>
  :root{
    --bg:#fbfaf7; --ink:#16150f; --muted:#6b6a60; --line:#e7e4da; --card:#fff; --accent:#165d47;
  }
  [data-preview-theme="dark"]{
    --bg:#0e1110; --ink:#eef1ee; --muted:#9aa39c; --line:#232a26; --card:#141a17; --accent:#5be3a9;
  }
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  header{display:flex;align-items:center;justify-content:space-between;padding:18px 28px;border-bottom:1px solid var(--line)}
  .logo{font-weight:700;letter-spacing:-.02em}
  nav a{color:var(--muted);text-decoration:none;margin-left:18px;font-size:14px}
  main{max-width:820px;margin:0 auto;padding:56px 28px 120px}
  h1{font-size:clamp(30px,5vw,46px);line-height:1.1;letter-spacing:-.03em;margin:0 0 14px}
  p.lede{color:var(--muted);max-width:52ch;margin:0 0 28px}
  .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-top:34px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px}
  .card h3{margin:0 0 6px;font-size:15px}
  .card p{margin:0;color:var(--muted);font-size:14px}
  footer{border-top:1px solid var(--line);padding:22px 28px;color:var(--muted);font-size:13px}
  .badge{display:inline-block;font-size:12px;border:1px solid var(--line);border-radius:999px;padding:3px 10px;color:var(--muted);margin-bottom:18px}
</style>
</head>
<body>
<header>
  <div class="logo">${name.replace(/[<>&]/g, '')}</div>
  <nav><a href="#">Services</a><a href="#">Pricing</a><a href="#">Contact</a></nav>
</header>
<main>
  <span class="badge">live preview · ${site ? 'config loaded' : 'no site key'}</span>
  <h1>Everything you need, without reading every page.</h1>
  <p class="lede">This is a stand-in page so you can feel the widget in place. Move your mouse to the edge of the screen - the clerk peeks out from the corner, then opens when you click.</p>
  <div class="cards">
    <div class="card"><h3>Hours &amp; availability</h3><p>Ask the clerk - it answers from the pages you indexed.</p></div>
    <div class="card"><h3>Pricing</h3><p>No invented numbers. If it is not in the source, it hands off.</p></div>
    <div class="card"><h3>Human hand-off</h3><p>Your email, one click away, whenever a visitor asks for a person.</p></div>
  </div>
</main>
<footer>Stand-in page rendered by Site-Mascot for preview purposes.</footer>
${key ? `<script src="/e/${key.replace(/[^A-Za-z0-9_-]/g, '')}.js" async></script>` : ''}
</body>
</html>`;

  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
});

export default embed;