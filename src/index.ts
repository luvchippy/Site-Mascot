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

app.route('/api', admin);
app.route('/', pub);
app.route('/', embed);

/** Everything else is a static asset from ./public (landing page, admin console, embed.js). */
app.notFound((c) => {
  if (!c.env.ASSETS) return c.text('Not found', 404);
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((err, c) => {
  console.error('noclerk error:', err);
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