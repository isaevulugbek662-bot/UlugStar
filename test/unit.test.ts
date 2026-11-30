import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../src/worker/lib/auth';
import { buildDays, generateSlotMinutes, type ScheduleConfig } from '../src/worker/lib/schedule';
import { bookingMessage, escapeHtml, extractChats, fetchRecentChats, sendTelegram } from '../src/worker/lib/telegram';
import { addDays, formatLocal, localToUtcIso, mondayOf, utcToLocal, weekdayOf } from '../src/worker/lib/time';
import { nameSchema, normalizePhone } from '../src/worker/lib/validation';

describe('vaqt (Asia/Tashkent)', () => {
  it('mahalliy vaqtni UTC ga o‘giradi (+05:00)', () => {
    expect(localToUtcIso('2026-12-01', 9 * 60)).toBe('2026-12-01T04:00:00.000Z');
    expect(localToUtcIso('2026-12-01', 2 * 60)).toBe('2026-11-30T21:00:00.000Z');
  });
  it('UTC ni mahalliy sanaga qaytaradi (yarim tun chegarasi)', () => {
    expect(utcToLocal('2026-11-30T21:00:00.000Z')).toEqual({ date: '2026-12-01', minutes: 120 });
    expect(formatLocal('2026-12-01T04:00:00.000Z')).toBe('01.12.2026 09:00');
  });
  it('hafta kunlari dushanbadan boshlanadi', () => {
    expect(weekdayOf('2026-11-30')).toBe(0); // dushanba
    expect(weekdayOf('2026-12-06')).toBe(6); // yakshanba
    expect(mondayOf('2026-12-03')).toBe('2026-11-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('slot generatori', () => {
  const cfg: ScheduleConfig = {
    availability: [{ weekday: 0, start_min: 540, end_min: 1140 }],
    breaks: [{ weekday: 0, start_min: 780, end_min: 840 }],
    daysOff: new Set(['2026-12-07']),
  };
  it('60 daqiqalik slotlar, tanaffus chiqarib tashlanadi', () => {
    const mins = generateSlotMinutes('2026-11-30', cfg);
    expect(mins).toEqual([540, 600, 660, 720, 840, 900, 960, 1020, 1080]);
  });
  it('dam olish kuni va ish vaqti yo‘q kunlarda slot yo‘q', () => {
    expect(generateSlotMinutes('2026-12-07', cfg)).toEqual([]);
    expect(generateSlotMinutes('2026-12-01', cfg)).toEqual([]);
  });
  it('oynaga to‘liq sig‘maydigan oxirgi slot qo‘shilmaydi', () => {
    const c2: ScheduleConfig = { availability: [{ weekday: 0, start_min: 540, end_min: 630 }], breaks: [], daysOff: new Set() };
    expect(generateSlotMinutes('2026-11-30', c2)).toEqual([540]);
  });
  it('band, guruh, to‘lgan va o‘tgan holatlarni ajratadi', () => {
    const now = new Date('2026-11-30T05:30:00.000Z'); // 10:30 Toshkent
    const days = buildDays('2026-11-30', 1, cfg, [
      { id: 1, type: 'individual', title: null, starts_at: localToUtcIso('2026-11-30', 660), capacity: 1, booked: 1 },
      { id: 2, type: 'group', title: 'A1', starts_at: localToUtcIso('2026-11-30', 720), capacity: 3, booked: 1 },
      { id: 3, type: 'group', title: 'A2', starts_at: localToUtcIso('2026-11-30', 840), capacity: 2, booked: 2 },
      { id: 4, type: 'individual', title: null, starts_at: localToUtcIso('2026-11-30', 900), capacity: 1, booked: 0 },
    ], now);
    const s = days[0].slots.map((x) => x.status);
    expect(s).toEqual(['past', 'past', 'busy', 'group', 'full', 'free', 'free', 'free', 'free']);
    expect(days[0].slots[3].group).toEqual({ id: 2, title: 'A1', capacity: 3, remaining: 2 });
  });
});

describe('validatsiya', () => {
  it('telefon raqamini normallashtiradi', () => {
    expect(normalizePhone('+998 90 123-45-67')).toBe('+998901234567');
    expect(normalizePhone('90 123 45 67')).toBe('+998901234567');
    expect(normalizePhone('998901234567')).toBe('+998901234567');
    expect(normalizePhone('+44 20 7946 0958')).toBe('+442079460958');
    // Janubiy Koreya
    expect(normalizePhone('+82 10 1234 5678')).toBe('+821012345678');
    expect(normalizePhone('+82 010 1234 5678')).toBe('+821012345678');
    expect(normalizePhone('010 1234 5678')).toBeNull();
    expect(normalizePhone('+82 10')).toBeNull();
    expect(normalizePhone('+998 90 123')).toBeNull();
    expect(normalizePhone('abc')).toBeNull();
    expect(normalizePhone('12')).toBeNull();
  });
  it('ismni tozalaydi va tekshiradi', () => {
    expect(nameSchema.parse('  Ali   Valiyev ')).toBe('Ali Valiyev');
    expect(nameSchema.parse("O'g'iloy")).toBe("O'g'iloy");
    expect(nameSchema.safeParse('<script>').success).toBe(false);
    expect(nameSchema.safeParse('A').success).toBe(false);
  });
});

describe('parol xeshi', () => {
  it('to‘g‘ri parolni qabul qiladi, noto‘g‘rini rad etadi', async () => {
    const h = await hashPassword('super-secret-1');
    expect(h).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await verifyPassword('super-secret-1', h)).toBe(true);
    expect(await verifyPassword('super-secret-2', h)).toBe(false);
    expect(await verifyPassword('x', undefined)).toBe(false);
    expect(await verifyPassword('x', 'garbage')).toBe(false);
  });
});

describe('telegram', () => {
  it('HTML ni ekranlaydi va xabarni formatlaydi', () => {
    expect(escapeHtml('<b>&')).toBe('&lt;b&gt;&amp;');
    const msg = bookingMessage({
      name: 'Ali <x>', phone: '+998901234567', startsAt: '2026-12-01T04:00:00.000Z',
      type: 'group', title: 'A1', capacity: 5, booked: 2,
    });
    expect(msg).toContain('01.12.2026 09:00 — Toshkent');
    expect(msg).toContain('01.12.2026 13:00 — Seul');
    expect(msg).toContain('Ali &lt;x&gt;');
    expect(msg).toContain('(2/5)');
    // Kechki dars Seulda ertasi kunga o'tadi
    expect(formatLocal('2026-12-01T16:00:00.000Z', 9 * 60)).toBe('02.12.2026 01:00');
    const opened = bookingMessage({ name: 'A', phone: '+1', startsAt: '2026-12-01T04:00:00.000Z', type: 'group', title: 'G', capacity: 6, booked: 1 });
    expect(opened).toContain('Yangi guruh ochildi');
  });
  it('sozlanmagan bo‘lsa yubormaydi, sozlangan bo‘lsa Bot API ga POST qiladi', async () => {
    expect(await sendTelegram({}, 'hi')).toBe(false);
    const calls: { url: string; body: any }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(init.body as string) });
      return new Response('{"ok":true}', { status: 200 });
    }) as unknown as typeof fetch;
    expect(await sendTelegram({ TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '42' }, 'hello', fake)).toBe(true);
    expect(calls[0].url).toBe('https://api.telegram.org/botT/sendMessage');
    expect(calls[0].body).toMatchObject({ chat_id: '42', text: 'hello', parse_mode: 'HTML' });
  });
  it('getUpdates javobidan noyob chatlarni ajratadi', async () => {
    const updates = {
      ok: true,
      result: [
        { update_id: 1, message: { chat: { id: 555, type: 'private', first_name: 'Roziya', username: 'roziya' }, text: 'salom' } },
        { update_id: 2, message: { chat: { id: 555, type: 'private', first_name: 'Roziya', username: 'roziya' }, text: 'yana' } },
        { update_id: 3, message: { chat: { id: -100, type: 'group', title: 'Ustozlar' } } },
        { update_id: 4, callback_query: {} },
      ],
    };
    expect(extractChats(updates)).toEqual([
      { id: 555, type: 'private', name: 'Roziya', username: 'roziya' },
      { id: -100, type: 'group', name: 'Ustozlar', username: null },
    ]);
    expect(extractChats(null)).toEqual([]);

    expect(await fetchRecentChats({})).toBeNull();
    let calledUrl = '';
    const fake = (async (url: string) => {
      calledUrl = url;
      return new Response(JSON.stringify(updates));
    }) as unknown as typeof fetch;
    expect(await fetchRecentChats({ TELEGRAM_BOT_TOKEN: 'T' }, fake)).toHaveLength(2);
    expect(calledUrl).toBe('https://api.telegram.org/botT/getUpdates?limit=100');
  });

  it('Telegram xatosi istisno tashlamaydi', async () => {
    const failing = (async () => {
      throw new Error('network');
    }) as unknown as typeof fetch;
    expect(await sendTelegram({ TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '1' }, 'x', failing)).toBe(false);
  });
});
