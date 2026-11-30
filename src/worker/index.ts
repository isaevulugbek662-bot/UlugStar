import { Hono } from 'hono';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv } from './env';
import { HttpError } from './lib/http';
import { adminRoutes } from './routes/admin';
import { publicRoutes } from './routes/public';

const app = new Hono<AppEnv>();

app.use(
  '/api/*',
  secureHeaders({
    contentSecurityPolicy: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    xFrameOptions: 'DENY',
    referrerPolicy: 'no-referrer',
  }),
);

app.route('/api/admin', adminRoutes);
app.route('/api', publicRoutes);

app.all('/api/*', (c) => c.json({ error: 'Topilmadi' }, 404));

// API dan tashqari so'rovlar statik frontendga (SPA) uzatiladi.
app.all('*', async (c) => {
  if (c.env.ASSETS) return c.env.ASSETS.fetch(c.req.raw);
  return c.text('Not found', 404);
});

app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
  console.error('Unhandled error', err);
  return c.json({ error: 'Serverda xatolik yuz berdi' }, 500);
});

export default app;
