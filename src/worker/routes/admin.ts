import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppEnv } from '../env';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSession,
  destroySession,
  isValidSession,
  verifyPassword,
} from '../lib/auth';
import { HttpError, isUniqueViolation, parseJson } from '../lib/http';
import { clientIp, hitRateLimit, resetRateLimit } from '../lib/rateLimit';
import { isScheduledSlot, loadScheduleConfig, parseSlotMinutes } from '../lib/schedule';
import { fetchRecentChats, sendTelegram } from '../lib/telegram';
import { addDays, isValidDate, todayLocal } from '../lib/time';
import { dayHoursSchema, dayOffSchema, groupDefaultsSchema, groupLessonSchema, groupLessonUpdateSchema, loginSchema, rulesSchema } from '../lib/validation';
import { loadGroupDefaults } from '../lib/booking';

const LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_SEC = 15 * 60;

export const adminRoutes = new Hono<AppEnv>();

// --- CSRF himoyasi: o'zgartiruvchi so'rovlar uchun maxsus sarlavha va bir xil Origin talab qilinadi.
adminRoutes.use('*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    if (c.req.header('x-requested-with') !== 'ziya-admin') throw new HttpError(403, 'Ruxsat yo‘q');
    const origin = c.req.header('origin');
    if (origin && origin !== new URL(c.req.url).origin) throw new HttpError(403, 'Ruxsat yo‘q');
  }
  c.header('Cache-Control', 'no-store');
  await next();
});

// --- Login (sessiyasiz ochiq yagona endpoint)
adminRoutes.post('/login', async (c) => {
  const body = await parseJson(c, loginSchema);
  const key = `login:${clientIp(c.req.raw)}`;
  if (await hitRateLimit(c.env.DB, key, LOGIN_ATTEMPTS, LOGIN_WINDOW_SEC)) {
    throw new HttpError(429, 'Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.');
  }
  if (!c.env.ADMIN_PASSWORD_HASH) throw new HttpError(503, 'Admin paroli sozlanmagan (ADMIN_PASSWORD_HASH)');
  if (!(await verifyPassword(body.password, c.env.ADMIN_PASSWORD_HASH))) {
    throw new HttpError(401, 'Parol noto‘g‘ri');
  }
  await resetRateLimit(c.env.DB, key);
  const token = await createSession(c.env.DB);
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Strict',
    path: '/api/admin',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return c.json({ ok: true });
});

// --- Qolgan barcha endpointlar sessiya talab qiladi
adminRoutes.use('*', async (c, next) => {
  if (c.req.path.endsWith('/admin/login')) return next();
  if (!(await isValidSession(c.env.DB, getCookie(c, SESSION_COOKIE)))) throw new HttpError(401, 'Avval tizimga kiring');
  await next();
});

adminRoutes.post('/logout', async (c) => {
  await destroySession(c.env.DB, getCookie(c, SESSION_COOKIE));
  deleteCookie(c, SESSION_COOKIE, { path: '/api/admin' });
  return c.json({ ok: true });
});

adminRoutes.get('/me', (c) => c.json({ authenticated: true }));

// --- Bronlar
adminRoutes.get('/bookings', async (c) => {
  const scope = c.req.query('scope') === 'past' ? 'past' : 'upcoming';
  const nowIso = new Date(Date.now() - 60 * 60_000).toISOString(); // davom etayotgan dars "kelgusi"da qoladi
  const { results } = await c.env.DB.prepare(
    `SELECT b.id, b.student_name AS name, b.phone, b.status, b.created_at AS createdAt,
            l.id AS lessonId, l.type, l.title, l.starts_at AS startsAt, l.status AS lessonStatus
       FROM bookings b JOIN lessons l ON l.id = b.lesson_id
      WHERE ${scope === 'upcoming' ? 'l.starts_at >= ?' : 'l.starts_at < ?'}
      ORDER BY l.starts_at ${scope === 'upcoming' ? 'ASC' : 'DESC'}, b.id
      LIMIT 500`,
  )
    .bind(nowIso)
    .all();
  return c.json({ bookings: results });
});

adminRoutes.delete('/bookings/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID noto‘g‘ri');
  const res = await c.env.DB.prepare(
    `UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'`,
  )
    .bind(new Date().toISOString(), id)
    .run();
  if (!res.meta.changes) throw new HttpError(404, 'Faol bron topilmadi');
  return c.json({ ok: true });
});

// --- Bekor qilingan bronlarni butunlay o'chirish (faqat bekor qilinganlar — faol bron o'chmaydi)
adminRoutes.delete('/cancelled-bookings/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID noto‘g‘ri');
  const res = await c.env.DB.prepare(`DELETE FROM bookings WHERE id = ? AND status = 'cancelled'`).bind(id).run();
  if (!res.meta.changes) throw new HttpError(404, 'Bekor qilingan bron topilmadi');
  return c.json({ ok: true });
});

adminRoutes.delete('/cancelled-bookings', async (c) => {
  const res = await c.env.DB.prepare(`DELETE FROM bookings WHERE status = 'cancelled'`).run();
  return c.json({ ok: true, deleted: res.meta.changes ?? 0 });
});

// --- Guruh darslari
adminRoutes.get('/lessons', async (c) => {
  const scope = c.req.query('scope') === 'past' ? 'past' : 'upcoming';
  const nowIso = new Date(Date.now() - 60 * 60_000).toISOString();
  const db = c.env.DB;
  const cmp = scope === 'upcoming' ? '>=' : '<';
  const [lessons, people] = await db.batch<Record<string, unknown>>([
    db
      .prepare(
        `SELECT l.id, l.title, l.starts_at AS startsAt, l.capacity,
                (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = l.id AND b.status = 'confirmed') AS booked
           FROM lessons l
          WHERE l.type = 'group' AND l.status = 'active' AND l.starts_at ${cmp} ?
          ORDER BY l.starts_at ${scope === 'upcoming' ? 'ASC' : 'DESC'} LIMIT 200`,
      )
      .bind(nowIso),
    db
      .prepare(
        `SELECT b.id, b.lesson_id AS lessonId, b.student_name AS name, b.phone
           FROM bookings b JOIN lessons l ON l.id = b.lesson_id
          WHERE l.type = 'group' AND l.status = 'active' AND b.status = 'confirmed' AND l.starts_at ${cmp} ?
          ORDER BY b.id`,
      )
      .bind(nowIso),
  ]);
  const byLesson = new Map<number, unknown[]>();
  for (const p of people.results) {
    const list = byLesson.get(p.lessonId as number) ?? [];
    list.push({ id: p.id, name: p.name, phone: p.phone });
    byLesson.set(p.lessonId as number, list);
  }
  return c.json({ lessons: lessons.results.map((l) => ({ ...l, participants: byLesson.get(l.id as number) ?? [] })) });
});

adminRoutes.post('/lessons', async (c) => {
  const body = await parseJson(c, groupLessonSchema);
  if (Date.parse(body.startsAt) <= Date.now()) throw new HttpError(400, 'O‘tib ketgan vaqtga dars yaratib bo‘lmaydi');
  const db = c.env.DB;
  if (!isScheduledSlot(body.startsAt, await loadScheduleConfig(db))) {
    throw new HttpError(400, 'Bu vaqt ish jadvalida yo‘q (ish vaqti, tanaffus yoki dam olish kunini tekshiring)');
  }
  try {
    const [, inserted] = await db.batch<{ id: number }>([
      // Shu vaqtdagi bo'sh (bronsiz) individual yozuvni bo'shatamiz
      db
        .prepare(
          `UPDATE lessons SET status = 'cancelled'
            WHERE starts_at = ? AND status = 'active' AND type = 'individual'
              AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.lesson_id = lessons.id AND b.status = 'confirmed')`,
        )
        .bind(body.startsAt),
      db
        .prepare(`INSERT INTO lessons (type, title, starts_at, capacity) VALUES ('group', ?, ?, ?) RETURNING id`)
        .bind(body.title, body.startsAt, body.capacity),
    ]);
    return c.json({ lesson: { id: inserted.results[0].id } }, 201);
  } catch (err) {
    if (isUniqueViolation(err)) throw new HttpError(409, 'Bu vaqtda allaqachon dars yoki bron mavjud');
    throw err;
  }
});

adminRoutes.patch('/lessons/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID noto‘g‘ri');
  const body = await parseJson(c, groupLessonUpdateSchema);
  const db = c.env.DB;
  if (body.capacity !== undefined) {
    // Atomar: sig'imni band joylardan kam qilib bo'lmaydi
    const res = await db
      .prepare(
        `UPDATE lessons SET capacity = ?2
          WHERE id = ?1 AND type = 'group' AND status = 'active'
            AND (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = lessons.id AND b.status = 'confirmed') <= ?2`,
      )
      .bind(id, body.capacity)
      .run();
    if (!res.meta.changes) {
      const exists = await db.prepare(`SELECT 1 FROM lessons WHERE id = ? AND type = 'group' AND status = 'active'`).bind(id).first();
      if (!exists) throw new HttpError(404, 'Guruh darsi topilmadi');
      throw new HttpError(409, 'Sig‘im yozilgan o‘quvchilar sonidan kam bo‘lishi mumkin emas');
    }
  }
  if (body.title !== undefined) {
    const res = await db
      .prepare(`UPDATE lessons SET title = ? WHERE id = ? AND type = 'group' AND status = 'active'`)
      .bind(body.title, id)
      .run();
    if (!res.meta.changes) throw new HttpError(404, 'Guruh darsi topilmadi');
  }
  return c.json({ ok: true });
});

adminRoutes.delete('/lessons/:id', async (c) => {
  const id = Number(c.req.param('id'));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'ID noto‘g‘ri');
  const db = c.env.DB;
  const nowIso = new Date().toISOString();
  const [, res] = await db.batch([
    db
      .prepare(
        `UPDATE bookings SET status = 'cancelled', cancelled_at = ?
          WHERE lesson_id = ? AND status = 'confirmed'
            AND EXISTS (SELECT 1 FROM lessons WHERE id = bookings.lesson_id AND type = 'group' AND status = 'active')`,
      )
      .bind(nowIso, id),
    db.prepare(`UPDATE lessons SET status = 'cancelled' WHERE id = ? AND type = 'group' AND status = 'active'`).bind(id),
  ]);
  if (!res.meta.changes) throw new HttpError(404, 'Guruh darsi topilmadi');
  return c.json({ ok: true });
});

// --- Jadval sozlamalari
adminRoutes.get('/schedule-config', async (c) => {
  const db = c.env.DB;
  const [a, b, d, h] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT id, weekday, start_min AS startMin, end_min AS endMin FROM availability_rules ORDER BY weekday, start_min'),
    db.prepare('SELECT id, weekday, start_min AS startMin, end_min AS endMin, label FROM break_rules ORDER BY weekday, start_min'),
    db.prepare('SELECT date, reason FROM days_off WHERE date >= date(\'now\', \'-30 days\') ORDER BY date'),
    db.prepare(`SELECT date, slot_minutes FROM day_hours WHERE date >= date('now', '-2 days') ORDER BY date`),
  ]);
  return c.json({
    availability: a.results,
    breaks: b.results,
    daysOff: d.results,
    dayHours: (h.results as { date: string; slot_minutes: string }[]).map((r) => ({ date: r.date, slots: parseSlotMinutes(r.slot_minutes) })),
  });
});

// --- Bitta kunning dars soatlarini alohida belgilash (haftalik jadval o'rniga)
function dayParam(c: Context<AppEnv>): string {
  const date = c.req.param('date') ?? '';
  if (!isValidDate(date)) throw new HttpError(400, 'Sana noto‘g‘ri');
  if (date < addDays(todayLocal(), -1)) throw new HttpError(400, 'O‘tgan kunni o‘zgartirib bo‘lmaydi');
  return date;
}

adminRoutes.put('/day-hours/:date', async (c) => {
  const date = dayParam(c);
  const { slots } = await parseJson(c, dayHoursSchema);
  await c.env.DB.prepare(
    `INSERT INTO day_hours (date, slot_minutes) VALUES (?, ?)
     ON CONFLICT (date) DO UPDATE SET slot_minutes = excluded.slot_minutes, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
  )
    .bind(date, JSON.stringify(slots))
    .run();
  return c.json({ ok: true, date, slots });
});

/** Kunni yana haftalik jadvalga qaytarish */
adminRoutes.delete('/day-hours/:date', async (c) => {
  const date = dayParam(c);
  await c.env.DB.prepare('DELETE FROM day_hours WHERE date = ?').bind(date).run();
  return c.json({ ok: true });
});

function replaceRules(table: 'availability_rules' | 'break_rules') {
  return async (c: Context<AppEnv>) => {
    const { rules } = await parseJson(c, rulesSchema);
    const db = c.env.DB;
    const inserts = rules.map((r) =>
      table === 'break_rules'
        ? db.prepare('INSERT INTO break_rules (weekday, start_min, end_min, label) VALUES (?, ?, ?, ?)').bind(r.weekday, r.startMin, r.endMin, r.label ?? null)
        : db.prepare('INSERT INTO availability_rules (weekday, start_min, end_min) VALUES (?, ?, ?)').bind(r.weekday, r.startMin, r.endMin),
    );
    await db.batch([db.prepare(`DELETE FROM ${table}`), ...inserts]);
    return c.json({ ok: true });
  };
}

adminRoutes.put('/availability', replaceRules('availability_rules'));
adminRoutes.put('/breaks', replaceRules('break_rules'));

adminRoutes.post('/days-off', async (c) => {
  const body = await parseJson(c, dayOffSchema);
  await c.env.DB.prepare('INSERT INTO days_off (date, reason) VALUES (?, ?) ON CONFLICT (date) DO UPDATE SET reason = excluded.reason')
    .bind(body.date, body.reason ?? null)
    .run();
  return c.json({ ok: true }, 201);
});

adminRoutes.delete('/days-off/:date', async (c) => {
  const date = c.req.param('date');
  if (!isValidDate(date)) throw new HttpError(400, 'Sana noto‘g‘ri');
  await c.env.DB.prepare('DELETE FROM days_off WHERE date = ?').bind(date).run();
  return c.json({ ok: true });
});

// --- O'quvchi ochadigan guruhlar uchun standart sig'im va nom
adminRoutes.get('/settings', async (c) => {
  const d = await loadGroupDefaults(c.env.DB);
  return c.json({ groupCapacity: d.capacity, groupTitle: d.title });
});

adminRoutes.put('/settings', async (c) => {
  const body = await parseJson(c, groupDefaultsSchema);
  await c.env.DB.batch([
    c.env.DB.prepare(`INSERT INTO settings (key, value) VALUES ('group_default_capacity', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`).bind(
      String(body.groupCapacity),
    ),
    c.env.DB.prepare(`INSERT INTO settings (key, value) VALUES ('group_default_title', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`).bind(
      body.groupTitle,
    ),
  ]);
  return c.json({ ok: true });
});

// --- Telegram
adminRoutes.post('/telegram-test', async (c) => {
  const configured = !!(c.env.TELEGRAM_BOT_TOKEN && c.env.TELEGRAM_CHAT_ID);
  const sent = configured && (await sendTelegram(c.env, '✅ Verdicee: Telegram bildirishnomalari ishlayapti.'));
  return c.json({ configured, sent });
});

// Botga "salom" yozgan chatlarni ko'rsatadi — TELEGRAM_CHAT_ID ni topish uchun.
adminRoutes.get('/telegram-chats', async (c) => {
  try {
    const chats = await fetchRecentChats(c.env);
    return c.json({ tokenConfigured: chats !== null, chatIdConfigured: !!c.env.TELEGRAM_CHAT_ID, chats: chats ?? [] });
  } catch (err) {
    console.error('telegram-chats failed', err);
    throw new HttpError(503, 'Telegram bilan bog‘lanib bo‘lmadi. Bot tokenini tekshiring.');
  }
});
