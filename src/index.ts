import { Hono } from 'hono';
import type { Env } from './env';
import admin from './routes/admin';
import pub from './routes/public';
import embed from './routes/embed';
import { ensureSchema } from './schema';
import { setupStatus } from './setup';

const app = new Hono<{ Bindings: Env }>();

app.use('*', async (c, next) => {
  await next();
  c.header('x-content-type-options', 'nosniff');
  c.header('referrer-policy', 'strict-origin-when-cross-origin');
  c.header('x-frame-options', 'SAMEORIGIN');
});

/**
 * Paths that need D1. `/api/setup` is deliberately excluded: it has to answer
 * even when the database binding is missing, because that is exactly what it
 * reports to the setup screen.
 *
 * 需要 D1 的路径。`/api/setup` 故意排除在外：数据库没绑定时它也必须能响应，
 * 因为它就是给配置页报告这些问题的。
 */
const NO_DB = new Set(['/api/setup', '/api/login', '/api/logout', '/v1/health']);

function needsDatabase(path: string): boolean {
  if (NO_DB.has(path)) return false;
  return path.startsWith('/api/') || path.startsWith('/v1/');
}

/**
 * Nothing here provisions infrastructure. If the operator has not wired up a D1
 * database yet, say exactly that - instead of throwing "D1_ERROR: no such table".
 * If a database *is* bound but empty (for example right after re-binding one in
 * the dashboard), apply the bundled schema first - see src/schema.ts.
 *
 * 这里不负责创建云资源。如果用户还没绑定 D1，就直接说清楚；如果 D1 已绑定但
 * 是空库（例如刚在控制台里重新绑定），会先自动建表 —— 见 src/schema.ts。
 */
app.use('*', async (c, next) => {
  if (needsDatabase(c.req.path)) {
    if (!c.env.DB) {
      return c.json(
        {
          error: 'database_not_configured',
          message:
            'No D1 database is bound to this Worker. Run `npm run deploy` (it creates and binds one automatically), or bind a database in the dashboard, then redeploy.',
          messageZh:
            '这个 Worker 还没有绑定 D1 数据库。运行 `npm run deploy`（会自动创建并绑定），或在控制台里绑定一个数据库后重新部署。',
          docs: 'https://luvchippy.github.io/Site-Mascot/docs/',
        },
        503,
      );
    }
    await ensureSchema(c.env);
  }
  await next();
});

/**
 * Public self-check used by the console's setup screen. No auth, no secrets.
 * Registered before the admin router so its catch-all auth gate cannot swallow it.
 * 控制台配置页用的公开自检接口。不需要登录，也不返回任何密钥。
 * 必须在 admin 路由之前注册，否则会被它的登录校验中间件拦掉。
 */
app.get('/api/setup', async (c) => {
  if (c.env.DB) {
    try {
      await ensureSchema(c.env);
    } catch {
      // Reported through `schema: false` below.
      // 建表失败会在下面的 schema 字段里体现。
    }
  }
  return c.json(await setupStatus(c.env));
});

app.route('/api', admin);

/**
 * The console is the product. `/` used to serve the landing page, which made a
 * freshly deployed Worker look like it was a readme; now it goes straight to the
 * console. The marketing page still exists at /welcome.
 *
 * 控制台就是产品本身。`/` 以前是介绍页，刚部署完看起来像一篇 README；现在直接
 * 进控制台，介绍页保留在 /welcome。
 */
app.get('/', (c) => c.redirect('/app/', 302));
app.get('/index.html', (c) => c.redirect('/app/', 302));

app.route('/', pub);
app.route('/', embed);

/**
 * Everything else is a static asset from ./public (landing page, admin console, embed.js).
 * 其余路径都交给 ./public 里的静态资源（介绍页、控制台、embed.js）。
 */
app.notFound((c) => {
  if (!c.env.ASSETS) return c.text('Not found', 404);
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((err, c) => {
  console.error('Site-Mascot error:', err);
  const message = err instanceof Error ? err.message : 'Unexpected error';

  // The most common self-host mistake: a deploy that still points at the
  // placeholder database id. Say so instead of leaking a D1 stack trace.
  // 最常见的自建错误：部署时还指向占位 database_id。直接说明，别抛 D1 堆栈。
  if (/D1_ERROR|no such table|not found|does not exist/i.test(message)) {
    return c.json(
      {
        error: 'Database not reachable. This Worker now self-migrates: make sure a D1 database is bound, then reload. `npm run deploy` creates one for you.',
        errorZh:
          '数据库不可用。这个 Worker 现在会自动建表：确认已绑定 D1 后刷新即可；`npm run deploy` 会自动创建并绑定数据库。',
        detail: message,
      },
      503,
    );
  }

  return c.json({ error: message }, 500);
});

export default app;