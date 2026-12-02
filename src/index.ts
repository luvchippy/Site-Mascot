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
  return c.json({ error: message }, 500);
});

export default app;