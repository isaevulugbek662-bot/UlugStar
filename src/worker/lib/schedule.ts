import { LESSON_MINUTES, addDays, localToUtcIso, utcToLocal, weekdayOf } from './time';

export interface TimeRule {
  id?: number;
  weekday: number;
  start_min: number;
  end_min: number;
  label?: string | null;
}

export interface ScheduleConfig {
  availability: TimeRule[];
  breaks: TimeRule[];
  daysOff: Set<string>;
  /** Aniq sanalar uchun maxsus dars soatlari (haftalik jadval o'rniga) */
  dayHours?: Map<string, number[]>;
}

export interface LessonRow {
  id: number;
  type: 'individual' | 'group';
  title: string | null;
  starts_at: string;
  capacity: number;
  booked: number;
}

export type SlotStatus = 'free' | 'busy' | 'group' | 'full' | 'past';

export interface PublicSlot {
  startsAt: string;
  endsAt: string;
  status: SlotStatus;
  group?: { id: number; title: string; capacity: number; remaining: number };
}

export interface PublicDay {
  date: string;
  weekday: number;
  dayOff: boolean;
  slots: PublicSlot[];
}

/** Shu kun uchun jadval bo'yicha slot boshlanish daqiqalari (60 daqiqalik qadam). */
export function generateSlotMinutes(date: string, cfg: ScheduleConfig): number[] {
  if (cfg.daysOff.has(date)) return [];
  // Admin shu kun uchun soatlarni alohida belgilagan bo'lsa — faqat o'shalar
  const custom = cfg.dayHours?.get(date);
  if (custom) return [...custom].sort((a, b) => a - b);
  const wd = weekdayOf(date);
  const breaks = cfg.breaks.filter((b) => b.weekday === wd);
  const result = new Set<number>();
  for (const rule of cfg.availability.filter((r) => r.weekday === wd)) {
    for (let start = rule.start_min; start + LESSON_MINUTES <= rule.end_min; start += LESSON_MINUTES) {
      const end = start + LESSON_MINUTES;
      const overlapsBreak = breaks.some((b) => start < b.end_min && b.start_min < end);
      if (!overlapsBreak) result.add(start);
    }
  }
  return [...result].sort((a, b) => a - b);
}

/** Berilgan UTC vaqt jadvaldagi haqiqiy slotmi? */
export function isScheduledSlot(startsAtIso: string, cfg: ScheduleConfig): boolean {
  const { date, minutes } = utcToLocal(startsAtIso);
  return generateSlotMinutes(date, cfg).includes(minutes);
}

export function buildDays(
  from: string,
  days: number,
  cfg: ScheduleConfig,
  lessons: LessonRow[],
  now: Date,
): PublicDay[] {
  const byStart = new Map(lessons.map((l) => [l.starts_at, l]));
  const nowMs = now.getTime();
  const out: PublicDay[] = [];

  for (let i = 0; i < days; i++) {
    const date = addDays(from, i);
    const starts = new Set(generateSlotMinutes(date, cfg).map((m) => localToUtcIso(date, m)));
    // Jadvaldan tashqarida qolgan guruh darslari va bronli darslarni ham ko'rsatamiz
    // (masalan, admin keyin shu kunning soatlarini o'zgartirgan bo'lsa — bron yo'qolib qolmaydi).
    for (const l of lessons) {
      if ((l.type === 'group' || l.booked > 0) && utcToLocal(l.starts_at).date === date) starts.add(l.starts_at);
    }
    const slots: PublicSlot[] = [...starts].sort().map((startsAt) => {
      const endsAt = new Date(Date.parse(startsAt) + LESSON_MINUTES * 60_000).toISOString();
      const lesson = byStart.get(startsAt);
      const past = Date.parse(startsAt) <= nowMs;
      if (lesson?.type === 'group') {
        const remaining = Math.max(0, lesson.capacity - lesson.booked);
        return {
          startsAt,
          endsAt,
          status: past ? 'past' : remaining > 0 ? 'group' : 'full',
          group: { id: lesson.id, title: lesson.title ?? 'Guruh darsi', capacity: lesson.capacity, remaining },
        };
      }
      if (past) return { startsAt, endsAt, status: 'past' };
      if (lesson && lesson.booked >= lesson.capacity) return { startsAt, endsAt, status: 'busy' };
      return { startsAt, endsAt, status: 'free' };
    });
    out.push({ date, weekday: weekdayOf(date), dayOff: cfg.daysOff.has(date), slots });
  }
  return out;
}

export async function loadScheduleConfig(db: D1Database): Promise<ScheduleConfig> {
  const [a, b, d, h] = await db.batch<Record<string, unknown>>([
    db.prepare('SELECT id, weekday, start_min, end_min FROM availability_rules ORDER BY weekday, start_min'),
    db.prepare('SELECT id, weekday, start_min, end_min, label FROM break_rules ORDER BY weekday, start_min'),
    db.prepare('SELECT date FROM days_off'),
    db.prepare(`SELECT date, slot_minutes FROM day_hours WHERE date >= date('now', '-2 days')`),
  ]);
  return {
    availability: a.results as unknown as TimeRule[],
    breaks: b.results as unknown as TimeRule[],
    daysOff: new Set((d.results as { date: string }[]).map((r) => r.date)),
    dayHours: new Map((h.results as { date: string; slot_minutes: string }[]).map((r) => [r.date, parseSlotMinutes(r.slot_minutes)])),
  };
}

/** Bazadagi JSON'ni xavfsiz o'qish: faqat 0..1380 oralig'idagi butun daqiqalar. */
export function parseSlotMinutes(raw: string): number[] {
  try {
    const v: unknown = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((m): m is number => Number.isInteger(m) && m >= 0 && m <= 1380))].sort((x, y) => x - y);
  } catch {
    return [];
  }
}

export async function loadLessons(db: D1Database, fromIso: string, toIso: string): Promise<LessonRow[]> {
  const { results } = await db
    .prepare(
      `SELECT l.id, l.type, l.title, l.starts_at, l.capacity,
              (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = l.id AND b.status = 'confirmed') AS booked
         FROM lessons l
        WHERE l.status = 'active' AND l.starts_at >= ? AND l.starts_at < ?
        ORDER BY l.starts_at`,
    )
    .bind(fromIso, toIso)
    .all<LessonRow>();
  return results;
}
