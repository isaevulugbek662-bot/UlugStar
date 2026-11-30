import { Hono, type Context } from 'hono';
import type { AppEnv } from '../env';
import { bookIndividual, joinGroup, loadGroupDefaults, openOrJoinGroupAt, type BookingError, type BookingResult } from '../lib/booking';
import { HttpError, parseJson } from '../lib/http';
import { clientIp, hitRateLimit } from '../lib/rateLimit';
import { buildDays, isScheduledSlot, loadLessons, loadScheduleConfig } from '../lib/schedule';
import { bookingMessage, sendTelegram } from '../lib/telegram';
import { LESSON_MINUTES, TZ, addDays, isValidDate, localToUtcIso, todayLocal } from '../lib/time';
import { groupBookingSchema, individualBookingSchema } from '../lib/validation';

/** O'quvchilar bugundan qancha kun oldinga yozila oladi (≈ 6 oy). Frontenddagi qiymat bilan bir xil bo'lsin. */
export const BOOKING_HORIZON_DAYS = 183;
const BOOKINGS_PER_IP_PER_HOUR = 10;
const MAX_SCHEDULE_DAYS = 42;

const ERROR_MESSAGES: Record<BookingError, [409 | 404 | 429, string]> = {
  slot_taken: [409, 'Kechirasiz, bu vaqt allaqachon band qilingan. Boshqa vaqtni tanlang.'],
  lesson_full: [409, 'Kechirasiz, bu guruh to‘lgan.'],
  lesson_not_found: [404, 'Guruh darsi topilmadi yoki yozilish yopilgan.'],
  already_booked: [409, 'Siz bu guruhga allaqachon yozilgansiz.'],
  too_many_bookings: [429, 'Bitta raqam bilan 5 tadan ortiq kelgusi darsga yozilib bo‘lmaydi.'],
};

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get('/health', (c) => c.json({ ok: true }));

publicRoutes.get('/schedule', async (c) => {
  const now = new Date();
  const today = todayLocal(now);
  const from = c.req.query('from') ?? today;
  const days = Number(c.req.query('days') ?? 7);
  if (!isValidDate(from)) throw new HttpError(400, 'Sana noto‘g‘ri');
  // 42 kun = kalendardagi 6 haftalik oy to'ri (bitta so'rovda butun oy)
  if (!Number.isInteger(days) || days < 1 || days > MAX_SCHEDULE_DAYS) throw new HttpError(400, `days 1..${MAX_SCHEDULE_DAYS} oralig‘ida bo‘lishi kerak`);
  if (from < addDays(today, -14) || from > addDays(today, BOOKING_HORIZON_DAYS)) {
    throw new HttpError(400, 'Sana ruxsat etilgan oraliqdan tashqarida');
  }

  const db = c.env.DB;
  const [cfg, lessons] = await Promise.all([
    loadScheduleConfig(db),
    loadLessons(db, localToUtcIso(from, 0), localToUtcIso(addDays(from, days), 0)),
  ]);
  const horizonEnd = localToUtcIso(addDays(today, BOOKING_HORIZON_DAYS + 1), 0);
  const result = buildDays(from, days, cfg, lessons, now).map((d) => ({
    ...d,
    // Bron oynasidan keyingi slotlarni yopiq deb ko'rsatamiz
    slots: d.slots.map((s) => (s.startsAt >= horizonEnd && s.status === 'free' ? { ...s, status: 'busy' as const } : s)),
  }));

  c.header('Cache-Control', 'no-store');
  // Diqqat: javobda hech qanday o'quvchi ismi yoki telefoni yo'q — faqat holat va bo'sh joylar soni.
  return c.json({ timezone: TZ, lessonMinutes: LESSON_MINUTES, now: now.toISOString(), today, days: result });
});

async function guardBookingRate(c: Context<AppEnv>) {
  if (await hitRateLimit(c.env.DB, `book:${clientIp(c.req.raw)}`, BOOKINGS_PER_IP_PER_HOUR, 3600)) {
    throw new HttpError(429, 'Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring.');
  }
}

function respond(c: Context<AppEnv>, res: BookingResult, who: { name: string; phone: string }) {
  if (!res.ok) {
    const [status, message] = ERROR_MESSAGES[res.error];
    return c.json({ error: message, code: res.error }, status);
  }
  const notify = sendTelegram(
    c.env,
    bookingMessage({ ...who, startsAt: res.lesson.startsAt, type: res.lesson.type, title: res.lesson.title, capacity: res.lesson.capacity, booked: res.lesson.booked }),
  );
  try {
    c.executionCtx.waitUntil(notify);
  } catch {
    /* test muhitida executionCtx bo'lmasligi mumkin */
  }
  // Bron darhol tasdiqlanadi. Javobda boshqa o'quvchilar haqida ma'lumot yo'q.
  return c.json(
    {
      booking: {
        id: res.bookingId,
        status: 'confirmed',
        type: res.lesson.type,
        title: res.lesson.title,
        startsAt: res.lesson.startsAt,
        endsAt: new Date(Date.parse(res.lesson.startsAt) + LESSON_MINUTES * 60_000).toISOString(),
      },
    },
    201,
  );
}

/** Vaqt kelajakda, bron oynasi ichida va ish jadvalida ekanini tekshiradi. */
async function assertBookableSlot(c: Context<AppEnv>, startsAt: string, now: Date) {
  if (Date.parse(startsAt) <= now.getTime()) throw new HttpError(400, 'O‘tib ketgan vaqtga yozilib bo‘lmaydi');
  const horizonEnd = localToUtcIso(addDays(todayLocal(now), BOOKING_HORIZON_DAYS + 1), 0);
  if (startsAt >= horizonEnd) throw new HttpError(400, `Faqat ${BOOKING_HORIZON_DAYS} kun oldinga yozilish mumkin`);
  const cfg = await loadScheduleConfig(c.env.DB);
  if (!isScheduledSlot(startsAt, cfg)) throw new HttpError(400, 'Bu vaqt dars jadvalida mavjud emas');
}

publicRoutes.post('/bookings/individual', async (c) => {
  const body = await parseJson(c, individualBookingSchema);
  await guardBookingRate(c);
  const now = new Date();
  await assertBookableSlot(c, body.startsAt, now);
  const res = await bookIndividual(c.env.DB, { startsAt: body.startsAt, name: body.name, phone: body.phone, now });
  return respond(c, res, body);
});

/** Bo'sh vaqtda "Guruh" tanlansa: guruh ochiladi yoki shu vaqtdagi guruhga qo'shiladi. */
publicRoutes.post('/bookings/open-group', async (c) => {
  const body = await parseJson(c, individualBookingSchema);
  await guardBookingRate(c);
  const now = new Date();
  await assertBookableSlot(c, body.startsAt, now);
  const defaults = await loadGroupDefaults(c.env.DB);
  const res = await openOrJoinGroupAt(c.env.DB, { startsAt: body.startsAt, name: body.name, phone: body.phone, now, defaults });
  return respond(c, res, body);
});

publicRoutes.post('/bookings/group', async (c) => {
  const body = await parseJson(c, groupBookingSchema);
  await guardBookingRate(c);
  const res = await joinGroup(c.env.DB, { lessonId: body.lessonId, name: body.name, phone: body.phone, now: new Date() });
  return respond(c, res, body);
});
