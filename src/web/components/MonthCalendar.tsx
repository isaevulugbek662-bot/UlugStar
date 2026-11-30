import type { Day } from '../lib/api';
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT, addDays, formatDayMonth, mondayOf, weekdayOf } from '../lib/time';

/** Kalendardagi bitta kunning umumiy holati (rang shu bo'yicha tanlanadi). */
export type DayKind = 'free' | 'group' | 'full' | 'off' | 'past' | 'closed' | 'loading';

export interface DaySummary {
  kind: DayKind;
  /** Individual yozilish mumkin bo'lgan bo'sh vaqtlar soni */
  free: number;
  /** Guruhlarda qolgan bo'sh joylar soni */
  seats: number;
}

/** Kunning holati: bo'sh vaqt bormi, faqat guruhmi, to'liq bandmi, dam olishmi. */
export function summarizeDay(date: string, day: Day | undefined, today: string, lastDate: string): DaySummary {
  if (date < today) return { kind: 'past', free: 0, seats: 0 };
  if (date > lastDate) return { kind: 'closed', free: 0, seats: 0 };
  if (!day) return { kind: 'loading', free: 0, seats: 0 };
  const free = day.slots.filter((s) => s.status === 'free').length;
  const seats = day.slots.reduce((n, s) => n + (s.status === 'group' ? (s.group?.remaining ?? 0) : 0), 0);
  if (free > 0) return { kind: 'free', free, seats };
  if (seats > 0) return { kind: 'group', free, seats };
  if (day.dayOff || day.slots.length === 0) return { kind: 'off', free, seats };
  if (day.slots.every((s) => s.status === 'past')) return { kind: 'past', free, seats };
  return { kind: 'full', free, seats };
}

export const isBookable = (k: DayKind) => k === 'free' || k === 'group';

/** "2026-12" -> 6 haftalik (yoki kamroq) to'rning birinchi va oxirgi kuni. */
export function monthGrid(month: string): { start: string; end: string; dates: string[] } {
  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const start = mondayOf(first);
  const lead = Math.round((Date.parse(first) - Date.parse(start)) / 86400_000);
  const weeks = Math.ceil((lead + daysInMonth) / 7);
  const dates = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  return { start, end: dates[dates.length - 1], dates };
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

export function monthTitle(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const name = MONTHS[m - 1];
  return `${name[0].toUpperCase()}${name.slice(1)} ${y}`;
}

const CELL: Record<DayKind, string> = {
  free: 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200 hover:bg-emerald-100 hover:ring-emerald-400',
  group: 'bg-indigo-50 text-indigo-950 ring-1 ring-indigo-200 hover:bg-indigo-100 hover:ring-indigo-400',
  full: 'bg-rose-50 text-rose-400 ring-1 ring-rose-100 hover:ring-rose-300',
  off: 'bg-stone-100 text-stone-400 hover:bg-stone-200/70',
  past: 'text-stone-300',
  closed: 'text-stone-300',
  loading: 'animate-pulse bg-stone-100 text-stone-300',
};

const NOTE_COLOR: Record<DayKind, string> = {
  free: 'text-emerald-700',
  group: 'text-indigo-600',
  full: 'text-rose-400',
  off: 'text-stone-400',
  past: '',
  closed: '',
  loading: '',
};

function cellNote(s: DaySummary): string {
  switch (s.kind) {
    case 'free':
      return `${s.free} ta`;
    case 'group':
      return `${s.seats} joy`;
    case 'full':
      return 'band';
    case 'off':
      return 'dam';
    default:
      return '';
  }
}

function cellAria(date: string, s: DaySummary): string {
  const label = `${WEEKDAYS[weekdayOf(date)]}, ${formatDayMonth(date)}`;
  const state = {
    free: `${s.free} ta bo‘sh vaqt${s.seats ? `, guruhda ${s.seats} joy` : ''}`,
    group: `faqat guruh darsi, ${s.seats} ta joy`,
    full: 'hamma vaqt band',
    off: 'dam olish kuni',
    past: 'o‘tgan kun',
    closed: 'hali yozilish ochilmagan',
    loading: 'yuklanmoqda',
  }[s.kind];
  return `${label} — ${state}`;
}

export function MonthCalendar({
  month,
  days,
  today,
  lastDate,
  selected,
  onSelect,
  onPrev,
  onNext,
  canPrev,
  canNext,
  onToday,
  marked,
}: {
  /** Belgilangan kunlar (masalan, admin uchun: soatlari alohida o'zgartirilgan kunlar) */
  marked?: Set<string>;
  month: string;
  days: Map<string, Day> | null;
  today: string;
  lastDate: string;
  selected: string | null;
  onSelect: (date: string) => void;
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
  onToday: () => void;
}) {
  const { dates } = monthGrid(month);
  const isCurrentMonth = today.startsWith(month);

  return (
    <section className="rounded-3xl bg-white/95 p-4 shadow-2xl shadow-black/25 ring-1 ring-white/40 backdrop-blur sm:p-5" aria-label="Dars kalendari">
      <header className="mb-4 flex items-center gap-2">
        <NavButton label="Oldingi oy" onClick={onPrev} disabled={!canPrev}>
          ‹
        </NavButton>
        <div className="min-w-0 flex-1 text-center">
          <h2 className="text-lg font-bold tracking-tight text-stone-900" aria-live="polite">
            {monthTitle(month)}
          </h2>
          {!isCurrentMonth ? (
            <button onClick={onToday} className="text-xs font-medium text-brand-700 underline-offset-2 hover:underline">
              Bugunga qaytish
            </button>
          ) : (
            <p className="text-xs text-stone-400">Kunni tanlang</p>
          )}
        </div>
        <NavButton label="Keyingi oy" onClick={onNext} disabled={!canNext}>
          ›
        </NavButton>
      </header>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wide sm:gap-2" aria-hidden="true">
        {WEEKDAYS_SHORT.map((w, i) => (
          <span key={w} className={i === 6 ? 'text-rose-400' : 'text-stone-400'}>
            {w}
          </span>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2" role="grid">
        {dates.map((date) => {
          const s = summarizeDay(date, days?.get(date), today, lastDate);
          const outside = !date.startsWith(month);
          const isSel = date === selected;
          const isToday = date === today;
          const interactive = s.kind !== 'past' && s.kind !== 'closed' && s.kind !== 'loading';
          const note = cellNote(s);
          return (
            <button
              key={date}
              role="gridcell"
              disabled={!interactive}
              aria-selected={isSel}
              aria-current={isToday ? 'date' : undefined}
              aria-label={cellAria(date, s)}
              onClick={() => onSelect(date)}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition duration-150 disabled:cursor-default sm:rounded-2xl ${
                isSel ? 'z-10 scale-105 bg-brand-700 text-white shadow-lg shadow-brand-700/40 ring-2 ring-brand-700' : CELL[s.kind]
              } ${outside && !isSel ? 'opacity-45' : ''} ${isToday && !isSel ? 'outline-2 outline-offset-2 outline-amber-400' : ''} ${interactive ? 'active:scale-95' : ''}`}
            >
              <span className={`text-[15px] font-semibold tabular-nums leading-none sm:text-base ${s.kind === 'full' && !isSel ? 'line-through decoration-rose-300' : ''}`}>
                {Number(date.slice(8))}
              </span>
              <span className={`mt-1 h-3 text-[10px] font-medium leading-3 ${isSel ? 'text-white/85' : NOTE_COLOR[s.kind]}`}>{note}</span>
              {isToday && <span className={`absolute right-1 top-1 h-1.5 w-1.5 rounded-full ${isSel ? 'bg-amber-300' : 'bg-amber-400'}`} />}
              {marked?.has(date) && (
                <span className={`absolute left-1 top-0.5 text-[9px] leading-none ${isSel ? 'text-white' : 'text-sky-600'}`} aria-hidden="true">
                  ✎
                </span>
              )}
            </button>
          );
        })}
      </div>

      <CalendarLegend />
      {marked && (
        <p className="mt-1.5 flex items-center gap-2 text-xs text-stone-500">
          <span className="w-2.5 text-center text-sky-600">✎</span> Soatlari alohida o‘zgartirilgan kun
        </p>
      )}
    </section>
  );
}

function NavButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white text-2xl leading-none text-stone-700 shadow-sm transition hover:border-brand-600 hover:text-brand-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-stone-200 disabled:hover:text-stone-700"
    >
      <span className="-mt-0.5">{children}</span>
    </button>
  );
}

export function CalendarLegend() {
  const items: [string, string][] = [
    ['bg-emerald-400', 'Bo‘sh vaqt bor'],
    ['bg-indigo-400', 'Faqat guruh'],
    ['bg-rose-300', 'To‘liq band'],
    ['bg-stone-300', 'Dam olish'],
  ];
  return (
    <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-stone-100 pt-3 text-xs text-stone-600 sm:grid-cols-4 lg:grid-cols-2">
      {items.map(([dot, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
          {label}
        </li>
      ))}
      <li className="col-span-full flex items-center gap-2 text-stone-500">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-amber-400" />
        Bugun
      </li>
    </ul>
  );
}
