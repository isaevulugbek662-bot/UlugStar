import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { addDays, todayLocal } from '../src/worker/lib/time';
import { api, freeSlot, login, scheduleSlots, student } from './helpers';

describe('admin autentifikatsiyasi', () => {
  it('sessiyasiz admin API yopiq', async () => {
    expect((await api('/api/admin/bookings')).status).toBe(401);
    expect((await api('/api/admin/me')).status).toBe(401);
    expect((await api('/api/admin/me', { cookie: 'zya_admin=' + 'a'.repeat(64) })).status).toBe(401);
  });

  it('noto‘g‘ri parol rad etiladi, to‘g‘ri parol xavfsiz cookie beradi', async () => {
    const bad = await api('/api/admin/login', { body: { password: 'wrong' }, admin: true });
    expect(bad.status).toBe(401);

    const ok = await api('/api/admin/login', { body: { password: env.TEST_ADMIN_PASSWORD }, admin: true });
    expect(ok.status).toBe(200);
    const sc = ok.headers.get('set-cookie')!;
    expect(sc).toMatch(/HttpOnly/i);
    expect(sc).toMatch(/Secure/i);
    expect(sc).toMatch(/SameSite=Strict/i);
    expect(sc).toMatch(/Path=\/api\/admin/i);

    const cookie = sc.split(';')[0];
    expect((await api('/api/admin/me', { cookie })).status).toBe(200);
    // Bazada token ochiq holda saqlanmaydi
    const token = cookie.split('=')[1];
    const raw = await env.DB.prepare('SELECT token_hash FROM admin_sessions WHERE token_hash = ?').bind(token).first();
    expect(raw).toBeNull();
  });

  it('logout sessiyani bekor qiladi', async () => {
    const cookie = await login();
    expect((await api('/api/admin/logout', { method: 'POST', cookie, admin: true })).status).toBe(200);
    expect((await api('/api/admin/me', { cookie })).status).toBe(401);
  });

  it('login urinishlari cheklangan (brute-force himoyasi)', async () => {
    const ip = '198.51.100.9';
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) {
      codes.push((await api('/api/admin/login', { body: { password: 'nope' }, admin: true, ip })).status);
    }
    expect(codes.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(codes.slice(5)).toEqual([429, 429]);
    // Hatto to'g'ri parol ham blok davomida o'tmaydi
    expect((await api('/api/admin/login', { body: { password: env.TEST_ADMIN_PASSWORD }, admin: true, ip })).status).toBe(429);
  });

  it('CSRF: maxsus sarlavhasiz yoki begona Origin bilan o‘zgartirish taqiqlangan', async () => {
    const cookie = await login();
    expect((await api('/api/admin/days-off', { body: { date: '2030-01-01' }, cookie })).status).toBe(403);
    expect(
      (await api('/api/admin/days-off', { body: { date: '2030-01-01' }, cookie, admin: true, headers: { origin: 'https://evil.example' } })).status,
    ).toBe(403);
  });
});

describe('admin boshqaruvi', () => {
  it('bronlar ro‘yxatida ism va telefon ko‘rinadi; bekor qilingach slot bo‘shaydi', async () => {
    const cookie = await login();
    const slot = await freeSlot(0);
    const s = student(800);
    const b = await api('/api/bookings/individual', { body: { startsAt: slot, ...s } });
    expect(b.status).toBe(201);

    const list = await api('/api/admin/bookings', { cookie });
    expect(list.status).toBe(200);
    const mine = list.json.bookings.find((x: any) => x.id === b.json.booking.id);
    expect(mine).toMatchObject({ name: s.name, phone: s.phone, status: 'confirmed', type: 'individual' });

    expect((await api(`/api/admin/bookings/${b.json.booking.id}`, { method: 'DELETE', cookie, admin: true })).status).toBe(200);
    expect((await api(`/api/admin/bookings/${b.json.booking.id}`, { method: 'DELETE', cookie, admin: true })).status).toBe(404);
    expect((await scheduleSlots()).find((x) => x.startsAt === slot)?.status).toBe('free');
    // Endi boshqa o'quvchi shu vaqtni band qila oladi
    expect((await api('/api/bookings/individual', { body: { startsAt: slot, ...student(801) } })).status).toBe(201);
  });

  it('band individual slotga guruh yaratib bo‘lmaydi; sig‘imni band joydan kam qilib bo‘lmaydi', async () => {
    const cookie = await login();
    const slot = await freeSlot(0);
    await api('/api/bookings/individual', { body: { startsAt: slot, ...student(802) } });
    const clash = await api('/api/admin/lessons', { body: { startsAt: slot, title: 'B1', capacity: 4 }, cookie, admin: true });
    expect(clash.status).toBe(409);

    const gslot = await freeSlot(0);
    const g = await api('/api/admin/lessons', { body: { startsAt: gslot, title: 'B1', capacity: 4 }, cookie, admin: true });
    expect(g.status).toBe(201);
    await api('/api/bookings/group', { body: { lessonId: g.json.lesson.id, ...student(803) } });
    await api('/api/bookings/group', { body: { lessonId: g.json.lesson.id, ...student(804) } });
    await api('/api/bookings/group', { body: { lessonId: g.json.lesson.id, ...student(806) } });
    const id = g.json.lesson.id;
    expect((await api(`/api/admin/lessons/${id}`, { method: 'PATCH', body: { capacity: 2 }, cookie, admin: true })).status).toBe(409);
    expect((await api(`/api/admin/lessons/${id}`, { method: 'PATCH', body: { capacity: 3, title: 'B1 kechki' }, cookie, admin: true })).status).toBe(200);
    expect((await api('/api/bookings/group', { body: { lessonId: id, ...student(805) } })).json.code).toBe('lesson_full');

    const lessons = await api('/api/admin/lessons', { cookie });
    const mine = lessons.json.lessons.find((l: any) => l.id === id);
    expect(mine).toMatchObject({ title: 'B1 kechki', capacity: 3, booked: 3 });
    expect(mine.participants.map((p: any) => p.name)).toEqual([student(803).name, student(804).name, student(806).name]);
  });

  it('guruh sig‘imi va vaqti backendda tekshiriladi', async () => {
    const cookie = await login();
    const slot = await freeSlot(0);
    for (const body of [
      { startsAt: slot, title: 'X', capacity: 4 },
      { startsAt: slot, title: 'Guruh', capacity: 1 },
      { startsAt: slot, title: 'Guruh', capacity: 500 },
      { startsAt: '2020-01-01T04:00:00Z', title: 'Guruh', capacity: 4 },
      { startsAt: new Date(Date.parse(slot) + 15 * 60_000).toISOString(), title: 'Guruh', capacity: 4 },
    ]) {
      expect((await api('/api/admin/lessons', { body, cookie, admin: true })).status).toBe(400);
    }
  });

  it('dam olish kuni slotlarni yopadi va olib tashlanganda qaytaradi', async () => {
    const cookie = await login();
    const date = addDays(todayLocal(), 20);
    const before = await api(`/api/schedule?from=${date}&days=1`);
    expect((await api('/api/admin/days-off', { body: { date, reason: 'Bayram' }, cookie, admin: true })).status).toBe(201);
    const during = await api(`/api/schedule?from=${date}&days=1`);
    expect(during.json.days[0].dayOff).toBe(true);
    expect(during.json.days[0].slots).toHaveLength(0);
    expect((await api(`/api/admin/days-off/${date}`, { method: 'DELETE', cookie, admin: true })).status).toBe(200);
    const after = await api(`/api/schedule?from=${date}&days=1`);
    expect(after.json.days[0].slots.length).toBe(before.json.days[0].slots.length);
  });

  it('haftalik ish vaqti va tanaffuslarni almashtiradi', async () => {
    const cookie = await login();
    const date = addDays(todayLocal(), 30);
    const cfg = await api('/api/admin/schedule-config', { cookie });
    expect(cfg.status).toBe(200);
    const original = cfg.json;

    const rules = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, startMin: 600, endMin: 840 }));
    expect((await api('/api/admin/availability', { method: 'PUT', body: { rules }, cookie, admin: true })).status).toBe(200);
    const br = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, startMin: 660, endMin: 720, label: 'Choy' }));
    expect((await api('/api/admin/breaks', { method: 'PUT', body: { rules: br }, cookie, admin: true })).status).toBe(200);

    const day = await api(`/api/schedule?from=${date}&days=1`);
    const hours = day.json.days[0].slots.map((s: any) => new Date(Date.parse(s.startsAt) + 5 * 3600_000).getUTCHours());
    expect(hours).toEqual([10, 12, 13]);

    expect(
      (await api('/api/admin/availability', { method: 'PUT', body: { rules: [{ weekday: 0, startMin: 600, endMin: 500 }] }, cookie, admin: true })).status,
    ).toBe(400);

    // Asl holatga qaytarish
    await api('/api/admin/availability', { method: 'PUT', body: { rules: original.availability }, cookie, admin: true });
    await api('/api/admin/breaks', {
      method: 'PUT',
      body: { rules: original.breaks.map((b: any) => ({ weekday: b.weekday, startMin: b.startMin, endMin: b.endMin, label: b.label ?? undefined })) },
      cookie,
      admin: true,
    });
  });

  it('o‘quvchi ochadigan guruh sig‘imi va nomini sozlash', async () => {
    expect((await api('/api/admin/settings')).status).toBe(401);
    const cookie = await login();
    expect((await api('/api/admin/settings', { cookie })).json).toEqual({ groupCapacity: 6, groupTitle: 'Koreys tili — guruh' });

    for (const body of [{ groupCapacity: 1, groupTitle: 'Guruh' }, { groupCapacity: 4, groupTitle: 'X' }, { groupCapacity: 99, groupTitle: 'Guruh' }]) {
      expect((await api('/api/admin/settings', { method: 'PUT', body, cookie, admin: true })).status).toBe(400);
    }
    expect((await api('/api/admin/settings', { method: 'PUT', body: { groupCapacity: 2, groupTitle: 'Kechki guruh' }, cookie, admin: true })).status).toBe(200);

    const slot = await freeSlot(0);
    const a = await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(960) } });
    expect(a.json.booking.title).toBe('Kechki guruh');
    await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(961) } });
    expect((await api('/api/bookings/open-group', { body: { startsAt: slot, ...student(962) } })).json.code).toBe('lesson_full');

    await api('/api/admin/settings', { method: 'PUT', body: { groupCapacity: 6, groupTitle: 'Koreys tili — guruh' }, cookie, admin: true });
  });

  it('Telegram sozlanmagan bo‘lsa test xabari yuborilmaydi va xato bermaydi', async () => {
    const cookie = await login();
    const res = await api('/api/admin/telegram-test', { method: 'POST', cookie, admin: true });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ configured: false, sent: false });
  });

  it('chat ID qidirish faqat admin uchun va token bo‘lmasa xavfsiz javob beradi', async () => {
    expect((await api('/api/admin/telegram-chats')).status).toBe(401);
    const cookie = await login();
    const res = await api('/api/admin/telegram-chats', { cookie });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ tokenConfigured: false, chatIdConfigured: false, chats: [] });
  });
});

describe('xavfsizlik sarlavhalari', () => {
  it('API javoblarida himoya sarlavhalari bor', async () => {
    const res = await api('/api/health');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
  });
  it('noma’lum API yo‘li 404', async () => {
    expect((await api('/api/nope')).status).toBe(404);
  });
});
