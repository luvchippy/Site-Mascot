import { Hono } from 'hono';
import type { Env } from './env';
import admin from './routes/admin';
import pub from './routes/public';
import embed from './routes/embed';

const app = new Hono<{ Bindings: Env }>();

app.use('*', async (c, next) => {
  await next();
  c.header('x-content-type-options', 'nosniff');
  c.header('referrer-policy', 'strict-origin-when-cross-origin');
  c.header('x-frame-options', 'SAMEORIGIN');
});

/**
 * Nothing here provisions infrastructure. If the operator has not wired up a D1
 * database yet, say exactly that - instead of throwing "D1_ERROR: no such table".
 */
const NEEDS_DB = /^\/(api|v1\/chat|v1\/sites?)/;

app.use('*', async (c, next) => {
  if (!c.env.DB && NEEDS_DB.test(c.req.path)) {
    return c.json(
      {
        error: 'database_not_configured',
        message:
          'No D1 database is bound to this Worker. Create one, uncomment "d1_databases" in wrangler.jsonc with your database_id, apply migrations/*.sql, then redeploy.',
        docs: 'https://luvchippy.github.io/Site-Mascot/docs/',
      },
      503,
    );
  }
  await next();
});

app.route('/api', admin);

/**
 * The console is the product. `/` used to serve the landing page, which made a
 * freshly deployed Worker look like it was a readme; now it goes straight to the
 * console. The marketing page still exists at /welcome.html.
 */
app.get('/', (c) => c.redirect('/app/', 302));
app.get('/index.html', (c) => c.redirect('/app/', 302));

app.route('/', pub);
app.route('/', embed);

/** Everything else is a static asset from ./public (landing page, admin console, embed.js). */
app.notFound((c) => {
  if (!c.env.ASSETS) return c.text('Not found', 404);
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((err, c) => {
  console.error('Site-Mascot error:', err);
  const message = err instanceof Error ? err.message : 'Unexpected error';

  // The most common self-host mistake: a deploy that still points at the
  // placeholder database id. Say so instead of leaking a D1 stack trace.
  if (/D1_ERROR|no such table|not found|does not exist/i.test(message)) {
    return c.json(
      {
        error: 'Database not reachable. Run `npm run setup` (creates D1 + writes database_id into wrangler.jsonc) or apply migrations/0001_init.sql, then redeploy.',
        detail: message,
      },
      503,
    );
  }

  return c.json({ error: message }, 500);
});

export default app;