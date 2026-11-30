import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { BOOKING_HORIZON_DAYS } from '../src/worker/routes/public';
import { addDays, todayLocal } from '../src/worker/lib/time';
import { api, freeSlot, login, scheduleSlots, student } from './helpers';

describe('ochiq jadval API', () => {
  it('haftalik jadvalni qaytaradi va shaxsiy ma’lumot chiqarmaydi', async () => {
    const slot = await freeSlot(0);
    const s = student(1);
    expect((await api('/api/bookings/individual', { body: { startsAt: slot, ...s } })).status).toBe(201);

    const res = await api('/api/schedule?days=7');
    expect(res.status).toBe(200);
    expect(res.json.timezone).toBe('Asia/Tashkent');
    expect(res.json.lessonMinutes).toBe(60);
    expect(res.json.days).toHaveLength(7);
    const raw = JSON.stringify(res.json);
    expect(raw).not.toContain(s.name);
    expect(raw).not.toContain(s.phone);
    expect(raw).not.toMatch(/phone|student_name/);
    const booked = res.json.days.flatMap((d: any) => d.slots).find((x: any) => x.startsAt === slot);
    expect(booked.status).toBe('busy');
  });

  it('kalendar uchun butun oyni (42 kun) bitta so‘rovda beradi', async () => {
    const res = await api('/api/schedule?days=42');
    expect(res.status).toBe(200);
    expect(res.json.days).toHaveLength(42);
    // Bron oynasidan (~6 oy) keyingi vaqtlar bo'sh ko'rinmaydi, oyna ichidagilar esa ochiq
    const far = await api(`/api/schedule?from=${addDays(todayLocal(), 178)}&days=10`);
    const inside = far.json.days.filter((d: { date: string }) => d.date <= addDays(todayLocal(), BOOKING_HORIZON_DAYS));
    expect(inside.length).toBeGreaterThan(0);
    const beyond = far.json.days.filter((d: { date: string }) => d.date > addDays(todayLocal(), BOOKING_HORIZON_DAYS));
    expect(beyond.length).toBeGreaterThan(0);
    expect(beyond.flatMap((d: { slots: { status: string }[] }) => d.slots).every((s: { status: string }) => s.status !== 'free')).toBe(true);
  });

  it('noto‘g‘ri parametrlarni rad etadi', async () => {
    expect((await api('/api/schedule?from=2026-13-40')).status).toBe(400);
    expect((await api('/api/schedule?days=100')).status).toBe(400);
    expect((await api('/api/schedule?days=43')).status).toBe(400);
    expect((await api('/api/schedule?days=0')).status).toBe(400);
    expect((await api('/api/schedule?from=2099-01-01')).status).toBe(400);
  });
});

describe('individual bron', () => {
  it('muvaffaqiyatli bron darhol tasdiqlanadi', async () => {
    const slot = await freeSlot(0);
    const res = await api('/api/bookings/individual', { body: { startsAt: slot, name: 'Aziza', phone: '90 111 22 33' } });
    expect(res.status).toBe(201);
    expect(res.json.booking).toMatchObject({ status: 'confirmed', type: 'individual', startsAt: slot });
    expect(Date.parse(res.json.booking.endsAt) - Date.parse(slot)).toBe(60 * 60_000);
    expect(JSON.stringify(res.json)).not.toContain('+998901112233');

    const row = await env.DB.prepare('SELECT phone FROM bookings WHERE id = ?').bind(res.json.booking.id).first<{ phone: string }>();
    expect(row?.phone).toBe('+998901112233');
  });

  it('band slotga ikkinchi bron qabul qilinmaydi', async () => {
    const slot = await freeSlot(0);
    expect((await api('/api/bookings/individual', { body: { startsAt: slot, ...student(2) } })).status).toBe(201);
    const second = await api('/api/bookings/individual', { body: { startsAt: slot, ...student(3) } });
    expect(second.status).toBe(409);
    expect(second.json.code).toBe('slot_taken');
  });

  it('PARALLEL 20 ta so‘rovdan faqat bittasi muvaffaqiyatli bo‘ladi', async () => {
    const slot = await freeSlot(0);
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => api('/api/bookings/individual', { body: { startsAt: slot, ...student(100 + i) } })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(19);
    const cnt = await env.DB.prepare(
      `SELECT COUNT(*) AS n FROM bookings b JOIN lessons l ON l.id = b.lesson_id WHERE l.starts_at = ? AND b.status = 'confirmed'`,
    ).bind(slot).first<{ n: number }>();
    expect(cnt?.n).toBe(1);
  });

  it('jadvalda yo‘q, o‘tgan va noto‘g‘ri vaqtlarni rad etadi', async () => {
    const slot = await freeSlot(0);
    const offGrid = new Date(Date.parse(slot) + 30 * 60_000).toISOString();
    expect((await api('/api/bookings/individual', { body: { startsAt: offGrid, ...student(4) } })).status).toBe(400);
    expect((await api('/api/bookings/individual', { body: { startsAt: '2020-01-01T04:00:00Z', ...student(4) } })).status).toBe(400);
    expect((await api('/api/bookings/individual', { body: { startsAt: 'kecha', ...student(4) } })).status).toBe(400);
  });

  it('ism va telefon backendda tekshiriladi', async () => {
    const slot = await freeSlot(0);
    const bad = [
      { startsAt: slot, name: '', phone: '+998901234567' },
      { startsAt: slot, name: 'Ali', phone: '123' },
      { startsAt: slot, name: '<img src=x>', phone: '+998901234567' },
      { startsAt: slot, name: 'Ali' },
      { startsAt: slot, name: 'Ali', phone: '+998901234567', website: 'spam' },
    ];
    for (const body of bad) expect((await api('/api/bookings/individual', { body })).status).toBe(400);
    const notJson = await api('/api/bookings/individual', { method: 'POST', headers: { 'content-type': 'text/plain' } });
    expect(notJson.status).toBe(415);
  });

  it('bitta raqam bilan 5 tadan ortiq kelgusi bron qilib bo‘lmaydi', async () => {
    const phone = '+998935550000';
    const slots = (await scheduleSlots()).filter((s) => s.status === 'free').slice(0, 6);
    const statuses: number[] = [];
    for (const s of slots) statuses.push((await api('/api/bookings/individual', { body: { startsAt: s.startsAt, name: 'Limit Test', phone } })).status);
    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(statuses[5]).toBe(429);
  });

  it('IP bo‘yicha rate limit ishlaydi', async () => {
    const ip = '203.0.113.7';
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) {
      codes.push((await api('/api/bookings/group', { body: { lessonId: 999999, ...student(300 + i) }, ip })).status);
    }
    expect(codes.slice(0, 10).every((c) => c === 404)).toBe(true);
    expect(codes.slice(10)).toEqual([429, 429]);
  });
});

describe('o‘quvchi bo‘sh vaqtda guruh ochadi (individual yoki guruhni tanlash)', () => {
  it('bo‘sh vaqtda guruh ochiladi, keyingi o‘quvchi shu guruhga qo‘shiladi', async () => {
    const slot = await freeSlot(0);
    const a = await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(900) } });
    expect(a.status).toBe(201);
    expect(a.json.booking).toMatchObject({ type: 'group', title: 'Koreys tili — guruh', startsAt: slot });

    const s1 = (await scheduleSlots()).find((s) => s.startsAt === slot)!;
    expect(s1.status).toBe('group');
    expect(s1.group).toMatchObject({ capacity: 6, remaining: 5 });

    // Ikkinchi o'quvchi ham "Guruh" ni tanlaydi — yangi dars emas, o'sha guruhga qo'shiladi
    const b = await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(901) } });
    expect(b.status).toBe(201);
    const lessons = await env.DB.prepare(`SELECT COUNT(*) AS n FROM lessons WHERE starts_at = ? AND status = 'active'`).bind(slot).first<{ n: number }>();
    expect(lessons?.n).toBe(1);
    expect((await scheduleSlots()).find((s) => s.startsAt === slot)!.group?.remaining).toBe(4);

    // Shu odam ikkinchi marta yozila olmaydi, individual ham bo'lmaydi
    expect((await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(900) } })).json.code).toBe('already_booked');
    expect((await api('/api/bookings/individual', { body: { startsAt: slot, ...student(902) } })).status).toBe(409);
  });

  it('individual band qilingan vaqtda guruh ochib bo‘lmaydi', async () => {
    const slot = await freeSlot(0);
    expect((await api('/api/bookings/individual', { body: { startsAt: slot, ...student(910) } })).status).toBe(201);
    const res = await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(911) } });
    expect(res.status).toBe(409);
    expect(res.json.code).toBe('slot_taken');
  });

  it('PARALLEL: 10 ta o‘quvchi bir vaqtda guruh ochmoqchi — bitta guruh, aynan 6 ta joy', async () => {
    const slot = await freeSlot(0);
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => api('/api/bookings/open-group', { body: { startsAt: slot, ...student(920 + i) } })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(6);
    expect(results.filter((r) => r.json?.code === 'lesson_full')).toHaveLength(4);
    const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM lessons WHERE starts_at = ? AND status = 'active'`).bind(slot).first<{ n: number }>();
    expect(n?.n).toBe(1);
  });

  it('PARALLEL: individual va guruh so‘rovlari aralash — vaqt faqat bitta turga beriladi', async () => {
    const slot = await freeSlot(0);
    const reqs = Array.from({ length: 10 }, (_, i) =>
      api(i % 2 ? '/api/bookings/individual' : '/api/bookings/open-group', { body: { startsAt: slot, ...student(940 + i) } }),
    );
    const results = await Promise.all(reqs);
    const ok = results.filter((r) => r.status === 201).map((r) => r.json.booking.type as string);
    const types = new Set(ok);
    expect(types.size).toBe(1);
    if (types.has('individual')) expect(ok).toHaveLength(1);
    const rows = await env.DB.prepare(
      `SELECT l.type, COUNT(b.id) AS n FROM lessons l LEFT JOIN bookings b ON b.lesson_id = l.id AND b.status = 'confirmed'
        WHERE l.starts_at = ? AND l.status = 'active' GROUP BY l.id`,
    )
      .bind(slot)
      .all<{ type: string; n: number }>();
    expect(rows.results).toHaveLength(1);
    expect(rows.results[0].n).toBe(ok.length);
  });
});

describe('guruh darslari', () => {
  async function createGroup(capacity: number, skip = 0) {
    const cookie = await login();
    const startsAt = await freeSlot(skip);
    const res = await api('/api/admin/lessons', { body: { startsAt, title: 'A1 guruh', capacity }, cookie, admin: true });
    expect(res.status).toBe(201);
    return { id: res.json.lesson.id as number, startsAt, cookie };
  }

  it('o‘quvchi guruhga qo‘shiladi, jadvalda qolgan joylar ko‘rinadi', async () => {
    const g = await createGroup(3);
    const res = await api('/api/bookings/group', { body: { lessonId: g.id, ...student(400) } });
    expect(res.status).toBe(201);
    expect(res.json.booking).toMatchObject({ type: 'group', title: 'A1 guruh', startsAt: g.startsAt });

    const slot = (await scheduleSlots()).find((s) => s.startsAt === g.startsAt)!;
    expect(slot.status).toBe('group');
    expect(slot.group).toEqual({ id: g.id, title: 'A1 guruh', capacity: 3, remaining: 2 });
  });

  it('guruh slotiga individual bron qilib bo‘lmaydi', async () => {
    const g = await createGroup(2);
    const res = await api('/api/bookings/individual', { body: { startsAt: g.startsAt, ...student(401) } });
    expect(res.status).toBe(409);
  });

  it('bir o‘quvchi bitta guruhga ikki marta yozila olmaydi', async () => {
    const g = await createGroup(5);
    const s = student(402);
    expect((await api('/api/bookings/group', { body: { lessonId: g.id, ...s } })).status).toBe(201);
    const again = await api('/api/bookings/group', { body: { lessonId: g.id, ...s } });
    expect(again.status).toBe(409);
    expect(again.json.code).toBe('already_booked');
  });

  it('PARALLEL: sig‘im 3 bo‘lsa, 15 ta so‘rovdan aynan 3 tasi o‘tadi; to‘lgach yangi bron yo‘q', async () => {
    const g = await createGroup(3);
    const results = await Promise.all(
      Array.from({ length: 15 }, (_, i) => api('/api/bookings/group', { body: { lessonId: g.id, ...student(500 + i) } })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409 && r.json.code === 'lesson_full')).toHaveLength(12);

    const late = await api('/api/bookings/group', { body: { lessonId: g.id, ...student(600) } });
    expect(late.status).toBe(409);
    const slot = (await scheduleSlots()).find((s) => s.startsAt === g.startsAt)!;
    expect(slot.status).toBe('full');
    expect(slot.group?.remaining).toBe(0);
  });

  it('mavjud bo‘lmagan yoki bekor qilingan guruhga yozilib bo‘lmaydi', async () => {
    const g = await createGroup(4);
    expect((await api(`/api/admin/lessons/${g.id}`, { method: 'DELETE', cookie: g.cookie, admin: true })).status).toBe(200);
    expect((await api('/api/bookings/group', { body: { lessonId: g.id, ...student(700) } })).status).toBe(404);
  });
});
