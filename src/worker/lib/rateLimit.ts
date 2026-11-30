/**
 * D1 asosidagi oddiy rate limiter (qo'shimcha pullik servis talab qilmaydi).
 * Hisoblagich bitta atomar UPSERT bilan oshiriladi.
 */
export async function hitRateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSec: number,
  now = Date.now(),
): Promise<boolean> {
  const windowStart = Math.floor(now / 1000 / windowSec) * windowSec;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start = ?2 THEN rate_limits.count + 1 ELSE 1 END,
         window_start = ?2
       RETURNING count`,
    )
    .bind(key, windowStart)
    .first<{ count: number }>();
  return (row?.count ?? 0) > limit;
}

export async function resetRateLimit(db: D1Database, key: string): Promise<void> {
  await db.prepare('DELETE FROM rate_limits WHERE key = ?').bind(key).run();
}

export function clientIp(req: Request): string {
  return req.headers.get('CF-Connecting-IP') ?? 'local';
}
