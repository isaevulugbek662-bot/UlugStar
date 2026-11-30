/** Barcha ko'rsatishlar Asia/Tashkent vaqt zonasida (foydalanuvchi qayerda bo'lishidan qat'i nazar). */
export const TZ = 'Asia/Tashkent';

export const WEEKDAYS = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba'];
export const WEEKDAYS_SHORT = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
export const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function tashkentParts(iso: string) {
  const p = Object.fromEntries(partsFmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export function formatTime(iso: string): string {
  return tashkentParts(iso).time;
}

/** "YYYY-MM-DD" -> "1-dekabr" */
export function formatDayMonth(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d}-${MONTHS[m - 1]}`;
}

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

export function formatFull(iso: string): string {
  const { date, time } = tashkentParts(iso);
  return `${WEEKDAYS[weekdayOf(date)]}, ${formatDayMonth(date)}, ${time}`;
}

// ---------------------------------------------------------------- Seul (Janubiy Koreya) vaqti
/** Janubiy Koreyadagi o'quvchilar uchun: Asia/Seoul (UTC+9), Toshkentdan 4 soat oldinda. */
export const SEOUL_TZ = 'Asia/Seoul';

const seoulFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: SEOUL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function seoulParts(iso: string) {
  const p = Object.fromEntries(seoulFmt.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** Seul vaqti "14:00"; agar Seulda boshqa kun bo'lsa — "(ertasi kuni)" qo'shiladi. */
export function formatTimeSeoul(iso: string, withDayNote = true): string {
  const s = seoulParts(iso);
  const t = tashkentParts(iso);
  return withDayNote && s.date !== t.date ? `${s.time} (ertasi kuni)` : s.time;
}

/** "Seshanba, 1-dekabr, 14:00" — Seul vaqti bo'yicha. */
export function formatFullSeoul(iso: string): string {
  const { date, time } = seoulParts(iso);
  return `${WEEKDAYS[weekdayOf(date)]}, ${formatDayMonth(date)}, ${time}`;
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function mondayOf(date: string): string {
  return addDays(date, -weekdayOf(date));
}

export function todayTashkent(): string {
  return tashkentParts(new Date().toISOString()).date;
}

export function minutesToHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

export function hhmmToMinutes(v: string): number {
  const [h, m] = v.split(':').map(Number);
  return h * 60 + m;
}
