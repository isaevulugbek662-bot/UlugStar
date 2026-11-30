/**
 * Asia/Tashkent vaqt zonasi UTC+05:00 va yozgi vaqtga o'tmaydi (2011 yildan beri),
 * shuning uchun doimiy siljish ishonchli. Ko'rsatishda frontend Intl API bilan
 * "Asia/Tashkent" zonasini ishlatadi.
 */
export const TZ = 'Asia/Tashkent';
export const TZ_OFFSET_MIN = 5 * 60;
export const LESSON_MINUTES = 60;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDate(date: string): boolean {
  const m = DATE_RE.exec(date);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function parseDate(date: string): [number, number, number] {
  const m = DATE_RE.exec(date);
  if (!m) throw new Error(`Invalid date: ${date}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Mahalliy sana + kun boshidan daqiqa -> UTC ISO satr */
export function localToUtcIso(date: string, minutes: number): string {
  const [y, mo, d] = parseDate(date);
  return new Date(Date.UTC(y, mo - 1, d, 0, minutes - TZ_OFFSET_MIN)).toISOString();
}

/** UTC vaqt -> mahalliy sana va daqiqa */
export function utcToLocal(input: string | Date): { date: string; minutes: number } {
  const t = typeof input === 'string' ? new Date(input) : input;
  const shifted = new Date(t.getTime() + TZ_OFFSET_MIN * 60_000);
  const date = shifted.toISOString().slice(0, 10);
  return { date, minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes() };
}

export function todayLocal(now: Date = new Date()): string {
  return utcToLocal(now).date;
}

export function addDays(date: string, days: number): string {
  const [y, mo, d] = parseDate(date);
  return new Date(Date.UTC(y, mo - 1, d + days)).toISOString().slice(0, 10);
}

/** 0 = Dushanba ... 6 = Yakshanba */
export function weekdayOf(date: string): number {
  const [y, mo, d] = parseDate(date);
  return (new Date(Date.UTC(y, mo - 1, d)).getUTCDay() + 6) % 7;
}

/** Berilgan sana joylashgan haftaning dushanbasi */
export function mondayOf(date: string): string {
  return addDays(date, -weekdayOf(date));
}

/** Kanonik ISO ko'rinish (taqqoslash uchun). Noto'g'ri bo'lsa null. */
export function canonicalIso(value: string): string | null {
  const t = Date.parse(value);
  if (Number.isNaN(t)) return null;
  return new Date(t).toISOString();
}

/** Asia/Seoul — UTC+09:00, yozgi vaqt yo'q (Toshkentdan 4 soat oldinda). */
export const SEOUL_OFFSET_MIN = 9 * 60;

/** "DD.MM.YYYY HH:MM" — standart Toshkent vaqtida, yoki berilgan siljishda (masalan, Seul). */
export function formatLocal(iso: string, offsetMin: number = TZ_OFFSET_MIN): string {
  const shifted = new Date(Date.parse(iso) + offsetMin * 60_000);
  const date = shifted.toISOString().slice(0, 10);
  const minutes = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
  const [y, mo, d] = date.split('-');
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${d}.${mo}.${y} ${hh}:${mm}`;
}

export function minutesToHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}
