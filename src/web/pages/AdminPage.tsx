import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { QuoteText, useStagedReveal } from '../components/Quote';
import { Alert, BrandHome, Button, Field, Modal, PageBackground, SiteFooter, SinceBadge, dayLabel, inputClass } from '../components/ui';
import { QUOTES, randomQuote } from '../lib/quotes';
import { adminApi, type AdminBooking, type AdminLesson, type Rule, type ScheduleConfig } from '../lib/adminApi';
import { ApiError, BOOKING_HORIZON_DAYS, publicApi, type Day, type Slot } from '../lib/api';
import { WEEKDAYS, addDays, formatDayMonth, formatFull, formatTime, formatTimeSeoul, hhmmToMinutes, minutesToHHMM, todayTashkent } from '../lib/time';
import { DualTime } from '../components/TimeZones';
import { MonthCalendar, addMonths, monthGrid } from '../components/MonthCalendar';

type Tab = 'calendar' | 'bookings' | 'groups' | 'hours' | 'daysoff' | 'telegram' | 'quotes';

const TABS: [Tab, string][] = [
  ['calendar', 'Jadval'],
  ['bookings', 'Bronlar'],
  ['groups', 'Guruhlar'],
  ['hours', 'Ish vaqti'],
  ['daysoff', 'Dam olish'],
  ['telegram', 'Telegram'],
  ['quotes', 'Hikmatlar'],
];

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'Xatolik yuz berdi');

export default function AdminPage() {
  const [auth, setAuth] = useState<'unknown' | 'in' | 'out'>('unknown');
  const [tab, setTab] = useState<Tab>('calendar');

  useEffect(() => {
    adminApi.me().then(
      () => setAuth('in'),
      () => setAuth('out'),
    );
  }, []);

  const background = (
    <PageBackground src="/bg/admin.webp" fallback="#08080a" focus="50% 45%" overlay="bg-linear-to-b from-black/45 via-black/10 to-black/55" />
  );

  if (auth === 'unknown')
    return (
      <>
        {background}
        <div className="relative z-10 p-8 text-center text-white/70">Yuklanmoqda…</div>
      </>
    );
  if (auth === 'out')
    return (
      <>
        {background}
        <Login onDone={() => setAuth('in')} />
      </>
    );

  return (
    <>
      {background}
      <div className="relative z-10 mx-auto min-h-dvh max-w-6xl px-4 pb-16">
        <header className="flex items-center justify-between py-5">
          <BrandHome href="/admin" subtitle="Admin paneli · Toshkent va Seul vaqti" onHome={() => setTab('calendar')} />
          <Button
            variant="glass"
            onClick={async () => {
              await adminApi.logout().catch(() => {});
              setAuth('out');
            }}
          >
            Chiqish
          </Button>
        </header>
        <nav className="no-scrollbar mb-4 flex gap-1 overflow-x-auto rounded-2xl bg-black/35 p-1.5 ring-1 ring-white/10 backdrop-blur-md">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                tab === id ? 'bg-white text-stone-900 shadow' : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        <main className="rounded-3xl bg-stone-50/95 p-4 shadow-2xl shadow-black/40 ring-1 ring-white/20 backdrop-blur-md sm:p-6">
          <AuthGuard onUnauthorized={() => setAuth('out')}>
            {tab === 'calendar' && <CalendarTab />}
            {tab === 'bookings' && <BookingsTab />}
            {tab === 'groups' && <GroupsTab />}
            {tab === 'hours' && <HoursTab />}
            {tab === 'daysoff' && <DaysOffTab />}
            {tab === 'telegram' && <TelegramTab />}
            {tab === 'quotes' && <QuotesTab />}
          </AuthGuard>
        </main>
        <SiteFooter />
      </div>
    </>
  );
}

/** Sessiya muddati tugasa, login sahifasiga qaytaradi. */
function AuthGuard({ children, onUnauthorized }: { children: ReactNode; onUnauthorized: () => void }) {
  useEffect(() => {
    const handler = (e: PromiseRejectionEvent) => {
      if (e.reason instanceof ApiError && e.reason.status === 401) onUnauthorized();
    };
    window.addEventListener('unhandledrejection', handler);
    return () => window.removeEventListener('unhandledrejection', handler);
  }, [onUnauthorized]);
  return <>{children}</>;
}

function useLoader<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);
  const reload = useCallback(async () => {
    setError(null);
    try {
      setData(await load());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) window.location.reload();
      setError(errMsg(e));
    }
  }, [load]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, error, reload };
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminApi.login(password);
      onDone();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="relative z-10 flex min-h-dvh flex-col px-4">
    <div className="flex flex-1 flex-col items-center justify-center gap-8 py-10 lg:flex-row lg:gap-16">
      <LoginQuote />
      <form onSubmit={submit} className="w-full max-w-sm shrink-0 space-y-4 rounded-3xl bg-white/95 p-7 shadow-2xl shadow-black/50 ring-1 ring-white/30 backdrop-blur-md">
        <div className="flex flex-col items-center text-center">
          <img src="/favicon.svg" alt="" className="mb-3 h-12 w-12 rounded-xl" />
          <div className="text-lg font-bold">
            Verdicee<sup className="ml-0.5 text-[0.6em] font-semibold text-amber-700">®</sup>
          </div>
          <SinceBadge onLight className="mt-1.5" />
          <h1 className="mt-4 text-sm font-medium text-stone-500">Admin paneliga kirish</h1>
        </div>
        <Field label="Parol">
          <input type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus required />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy || !password}>
          {busy ? 'Tekshirilmoqda…' : 'Kirish'}
        </Button>
      </form>
    </div>
    <SiteFooter />
    </div>
  );
}

function LoginQuote() {
  const [quote] = useState(randomQuote);
  const step = useStagedReveal(3);
  return (
    <div className="w-full max-w-md rounded-3xl bg-black/35 p-6 ring-1 ring-white/10 backdrop-blur-md sm:p-8">
      <div className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/80">Ilm haqida hikmat</div>
      <QuoteText quote={quote} step={step} size="md" />
    </div>
  );
}

// ---------------------------------------------------------------- Hikmatlar (faqat ko'rish)
function QuotesTab() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-semibold">Ilm haqida hikmatli so‘zlar</h2>
        <p className="text-sm text-stone-500">
          O‘quvchilar saytga kirganda shulardan biri tasodifiy tanlanib, avval o‘zbekcha, keyin koreyscha ko‘rsatiladi.
        </p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {QUOTES.map((q) => (
          <li key={q.ko} className="rounded-2xl border border-stone-200 bg-white p-4">
            <p lang="uz" className="font-serif text-lg leading-snug text-stone-900">
              “{q.uz}”
            </p>
            <p lang="ko" className="mt-2 break-keep text-stone-700">
              {q.ko}
            </p>
            <p className="mt-2 text-xs text-stone-500">— {q.source}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- Jadval (hafta ko'rinishi)
const HORIZON_DAYS = BOOKING_HORIZON_DAYS;

function CalendarTab() {
  const today = useMemo(todayTashkent, []);
  const lastDate = addDays(today, HORIZON_DAYS);
  const firstMonth = today.slice(0, 7);
  const lastMonth = lastDate.slice(0, 7);
  const [month, setMonth] = useState(firstMonth);
  const [active, setActive] = useState<string | null>(today);
  const [creating, setCreating] = useState<Slot | null>(null);
  const [editing, setEditing] = useState(false);
  const { data, error, reload } = useLoader(async () => {
    const grid = monthGrid(month);
    const from = grid.start < today ? today : grid.start;
    const to = grid.end > lastDate ? lastDate : grid.end;
    const count = Math.round((Date.parse(to) - Date.parse(from)) / 86400_000) + 1;
    const [sched, bookings, cfg] = await Promise.all([
      from <= to ? publicApi.schedule(from, count).then((r) => r.days) : Promise.resolve([] as Day[]),
      adminApi.bookings('upcoming'),
      adminApi.config(),
    ]);
    return {
      month,
      days: new Map(sched.map((d) => [d.date, d])),
      bookings: bookings.bookings,
      custom: new Map(cfg.dayHours.map((h) => [h.date, h.slots])),
    };
  }, [month]);
  // Eski oy ma'lumoti yangi oy yuklanguncha ko'rinmasin
  const ready = data?.month === month ? data : null;

  const byStart = useMemo(() => {
    const m = new Map<string, AdminBooking[]>();
    for (const b of ready?.bookings ?? []) if (b.status === 'confirmed') m.set(b.startsAt, [...(m.get(b.startsAt) ?? []), b]);
    return m;
  }, [ready]);

  const goMonth = (m: string) => {
    setMonth(m);
    setActive(m === firstMonth ? today : `${m}-01`);
  };

  const d = active ? ready?.days.get(active) : undefined;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,24rem)_1fr]">
      <MonthCalendar
        month={month}
        days={ready?.days ?? null}
        today={today}
        lastDate={lastDate}
        selected={active}
        onSelect={setActive}
        canPrev={month > firstMonth}
        canNext={month < lastMonth}
        onPrev={() => goMonth(addMonths(month, -1))}
        onNext={() => goMonth(addMonths(month, 1))}
        onToday={() => goMonth(firstMonth)}
        marked={new Set(ready?.custom.keys() ?? [])}
      />
      <div className="space-y-3">
      {error && <Alert>{error}</Alert>}
      <p className="text-sm text-stone-500">Kunni tanlang. «Soatlarni o‘zgartirish» — shu kuni qaysi soatlarda dars bo‘lishini belgilaysiz. Bo‘sh slotni bossangiz — guruh darsi yaratiladi.</p>
      {!ready && !error && <div className="h-64 animate-pulse rounded-2xl bg-stone-200/70" />}
      {ready && active && !d && <p className="rounded-2xl bg-white p-6 text-center text-sm text-stone-500">Kalendardan kunni tanlang.</p>}
      {ready && d && (
            <section key={d.date} className="rounded-2xl border border-stone-200 bg-white p-4">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{dayLabel(d.date, d.weekday)}</h3>
                  <p className="text-xs text-stone-500">
                    {d.dayOff ? '🌿 Dam olish kuni' : ready.custom.has(d.date) ? '✎ Bu kun uchun alohida soatlar' : 'Haftalik ish vaqti bo‘yicha'}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  ✏️ Soatlarni o‘zgartirish
                </Button>
              </div>
              {d.slots.length === 0 && <p className="py-4 text-center text-sm text-stone-400">{d.dayOff ? 'Dam olish kuni' : 'Dars yo‘q'}</p>}
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {d.slots.map((s) => {
                  const people = byStart.get(s.startsAt) ?? [];
                  const color =
                    s.status === 'free'
                      ? 'border-brand-600/40 bg-white hover:bg-brand-50'
                      : s.status === 'past'
                        ? 'border-stone-200 bg-stone-50 text-stone-400'
                        : s.group
                          ? 'border-indigo-300 bg-indigo-50'
                          : 'border-amber-300 bg-amber-50';
                  return (
                    <li key={s.startsAt}>
                      <button
                        disabled={s.status !== 'free'}
                        onClick={() => setCreating(s)}
                        className={`w-full rounded-xl border px-3 py-2 text-left text-sm disabled:cursor-default ${color}`}
                      >
                        <div className="font-semibold tabular-nums">{formatTime(s.startsAt)}<span className="ml-1 font-normal text-stone-400">· Seul {formatTimeSeoul(s.startsAt, false)}</span></div>
                        {s.group && (
                          <div>
                            {s.group.title} · {s.group.capacity - s.group.remaining}/{s.group.capacity}
                          </div>
                        )}
                        {!s.group && people.map((p) => <div key={p.id} className="truncate">{p.name}</div>)}
                        {s.status === 'free' && <div className="text-stone-400">bo‘sh</div>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
      )}
      </div>
      <CreateGroupDialog slot={creating} onClose={() => setCreating(null)} onCreated={reload} />
      {editing && d && ready && (
        <DayHoursDialog
          day={d}
          custom={ready.custom.has(d.date)}
          // Bronli yoki guruh ochilgan soatlar — ularni bu yerdan o'chirib bo'lmaydi
          bookedStarts={new Set(d.slots.filter((s) => s.group || s.status === 'busy' || s.status === 'full').map((s) => s.startsAt))}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            reload();
          }}
        />
      )}
    </div>
  );
}

/** Soat tanlash tugmalari uchun standart oraliq: 06:00 – 22:00 */
const HOUR_CHOICES = Array.from({ length: 17 }, (_, i) => (6 + i) * 60);

/** Bitta kunning dars soatlarini o'zgartirish oynasi. */
function DayHoursDialog({
  day,
  custom,
  bookedStarts,
  onClose,
  onSaved,
}: {
  day: Day;
  custom: boolean;
  bookedStarts: Set<string>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toMin = (iso: string) => hhmmToMinutes(formatTime(iso));
  const current = useMemo(() => day.slots.map((s) => toMin(s.startsAt)), [day]);
  const locked = useMemo(() => new Set([...bookedStarts].map(toMin)), [bookedStarts]);
  const [picked, setPicked] = useState<Set<number>>(() => new Set(current));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choices = [...new Set([...HOUR_CHOICES, ...current])].sort((a, b) => a - b);
  const sorted = [...picked].sort((a, b) => a - b);
  const overlap = sorted.some((m, i) => i > 0 && m - sorted[i - 1] < 60);

  function toggle(m: number) {
    if (locked.has(m)) return;
    // Funksional yangilash — tez-tez bosilganda ham hech bir bosish yo'qolmaydi
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(m)) next.delete(m);
      else next.add(m);
      return next;
    });
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onSaved();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      // Dam olish kuni bo'lsa — soat belgilash uni bekor qiladi
      if (day.dayOff) await adminApi.removeDayOff(day.date);
      await adminApi.setDayHours(day.date, sorted);
    });

  return (
    <Modal open onClose={onClose} title={`${formatDayMonth(day.date)} — dars soatlari`}>
      <div className="space-y-4">
        <p className="text-sm text-stone-600">
          Shu kuni dars bo‘ladigan soatlarni belgilang (har biri 60 daqiqa). Faqat <b>{dayLabel(day.date, day.weekday)}</b> uchun o‘zgaradi — haftalik jadval
          o‘zgarmaydi.
        </p>
        {day.dayOff && <Alert kind="info">Bu kun hozir dam olish kuni. Soatlarni saqlasangiz, dars kuniga aylanadi.</Alert>}

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {choices.map((m) => {
            const on = picked.has(m);
            const lock = locked.has(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => toggle(m)}
                aria-pressed={on}
                disabled={lock}
                title={lock ? 'Bu vaqtda bron yoki guruh bor' : undefined}
                className={`relative rounded-xl border-2 px-2 py-2 text-center transition active:scale-95 ${
                  on ? 'border-brand-600 bg-brand-700 text-white shadow' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                } ${lock ? 'cursor-not-allowed opacity-90' : ''}`}
              >
                <div className="font-semibold tabular-nums">{minutesToHHMM(m)}</div>
                <div className={`text-[10px] tabular-nums ${on ? 'text-white/75' : 'text-stone-400'}`}>Seul {minutesToHHMM((m + 240) % 1440)}</div>
                {lock && <span className="absolute -right-1 -top-1 rounded-full bg-amber-400 px-1 text-[9px] font-bold text-stone-900">band</span>}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 text-sm">
          <button type="button" className="rounded-lg px-2 py-1 text-brand-700 hover:bg-brand-50" onClick={() => setPicked(new Set([...HOUR_CHOICES.filter((m) => m >= 540 && m < 1140), ...locked]))}>
            09:00–19:00
          </button>
          <button type="button" className="rounded-lg px-2 py-1 text-stone-600 hover:bg-stone-100" onClick={() => setPicked(new Set(locked))}>
            Hammasini olib tashlash
          </button>
        </div>

        <p className="text-sm text-stone-500">
          Tanlangan: <b className="text-stone-900">{sorted.length} ta dars</b>
          {sorted.length === 0 && ' — o‘quvchilar bu kunga yozila olmaydi'}
        </p>
        {overlap && <Alert>Ikki dars orasida kamida 60 daqiqa bo‘lsin (masalan, 09:00 va 09:30 birga bo‘lmaydi).</Alert>}
        {error && <Alert>{error}</Alert>}

        <Button className="w-full" onClick={save} disabled={busy || overlap}>
          {busy ? 'Saqlanmoqda…' : 'Saqlash'}
        </Button>
        <div className="grid gap-2 sm:grid-cols-2">
          {custom && (
            <Button variant="secondary" disabled={busy} onClick={() => run(() => adminApi.resetDayHours(day.date))}>
              ↺ Haftalik jadvalga qaytarish
            </Button>
          )}
          {day.dayOff ? (
            <Button variant="secondary" disabled={busy} onClick={() => run(() => adminApi.removeDayOff(day.date))}>
              Dam olishni bekor qilish
            </Button>
          ) : (
            <Button
              variant="danger"
              disabled={busy || locked.size > 0}
              title={locked.size > 0 ? 'Bu kunda bronlar bor' : undefined}
              onClick={() => run(() => adminApi.addDayOff(day.date))}
            >
              🌿 Dam olish kuni qilish
            </Button>
          )}
        </div>
        {locked.size > 0 && (
          <p className="text-xs text-stone-500">«band» belgili soatlarda bron yoki guruh bor — ularni olib tashlash uchun avval «Bronlar» yoki «Guruhlar» bo‘limida bekor qiling.</p>
        )}
      </div>
    </Modal>
  );
}

function CreateGroupDialog({ slot, onClose, onCreated }: { slot: Slot | null; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState('Koreys tili — guruh');
  const [capacity, setCapacity] = useState(6);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setError(null), [slot]);
  if (!slot) return null;
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminApi.createLesson({ startsAt: slot!.startsAt, title, capacity });
      onCreated();
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title="Guruh darsi yaratish">
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-stone-50 p-3 text-sm font-medium"><DualTime startsAt={slot.startsAt} /><div className="mt-1 text-xs font-normal text-stone-500">60 daqiqa</div></div>
        <Field label="Guruh nomi">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
        </Field>
        <Field label="Sig‘im (o‘quvchilar soni)">
          <input type="number" min={2} max={50} className={inputClass} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} required />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" className="w-full" disabled={busy}>
          Yaratish
        </Button>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Bronlar
function BookingsTab() {
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const { data, error, reload } = useLoader(() => adminApi.bookings(scope), [scope]);
  const [msg, setMsg] = useState<string | null>(null);

  async function cancel(b: AdminBooking) {
    if (!confirm(`${b.name} — ${formatFull(b.startsAt)} bronini bekor qilasizmi?`)) return;
    try {
      await adminApi.cancelBooking(b.id);
      setMsg('Bron bekor qilindi');
      reload();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  async function remove(b: AdminBooking) {
    if (!confirm(`${b.name} — bekor qilingan bron ro‘yxatdan butunlay o‘chirilsinmi? Buni qaytarib bo‘lmaydi.`)) return;
    try {
      await adminApi.deleteCancelledBooking(b.id);
      setMsg('Bron o‘chirildi');
      reload();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  const cancelledCount = data?.bookings.filter((b) => b.status === 'cancelled').length ?? 0;

  async function removeAll() {
    if (!confirm(`Barcha bekor qilingan bronlar (kelgusi va o‘tgan) butunlay o‘chirilsinmi? Buni qaytarib bo‘lmaydi.`)) return;
    try {
      const res = await adminApi.deleteAllCancelled();
      setMsg(`${res.deleted} ta bekor qilingan bron o‘chirildi`);
      reload();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant={scope === 'upcoming' ? 'primary' : 'secondary'} onClick={() => setScope('upcoming')}>
          Kelgusi
        </Button>
        <Button variant={scope === 'past' ? 'primary' : 'secondary'} onClick={() => setScope('past')}>
          O‘tgan
        </Button>
        {cancelledCount > 0 && (
          <Button variant="danger" className="ml-auto" onClick={removeAll}>
            🗑 Bekor qilinganlarni tozalash ({cancelledCount})
          </Button>
        )}
      </div>
      {msg && <Alert kind="info">{msg}</Alert>}
      {error && <Alert>{error}</Alert>}
      {data?.bookings.length === 0 && <p className="py-8 text-center text-stone-500">Bronlar yo‘q</p>}
      <ul className="space-y-2">
        {data?.bookings.map((b) => (
          <li key={b.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3 ${b.status === 'cancelled' ? 'opacity-60' : ''}`}>
            <div className="allow-select min-w-0">
              <div className="font-medium">
                {b.name} <span className="font-normal text-stone-500">· {b.type === 'group' ? `Guruh: ${b.title}` : 'Individual'}</span>
              </div>
              <div className="text-sm text-stone-600">{formatFull(b.startsAt)} <span className="text-xs text-stone-400">· Seul {formatTimeSeoul(b.startsAt)}</span></div>
              <a href={`tel:${b.phone}`} className="text-sm text-brand-700 underline-offset-2 hover:underline">
                {b.phone}
              </a>
            </div>
            {b.status === 'confirmed' ? (
              scope === 'upcoming' && (
                <Button variant="danger" onClick={() => cancel(b)}>
                  Bekor qilish
                </Button>
              )
            ) : (
              <span className="flex items-center gap-2">
                <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600">Bekor qilingan</span>
                <button
                  onClick={() => remove(b)}
                  aria-label={`${b.name} bronini butunlay o‘chirish`}
                  title="Ro‘yxatdan o‘chirish"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-red-200 bg-white text-lg text-red-600 transition hover:bg-red-50 active:scale-95"
                >
                  ✕
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- Guruhlar
/** O'quvchi bo'sh vaqtda «Guruh» ni tanlab ochadigan guruhlar uchun standart sig'im va nom. */
function GroupDefaultsForm() {
  const { data, error } = useLoader(() => adminApi.settings(), []);
  const [capacity, setCapacity] = useState<number | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;
  const cap = capacity ?? data.groupCapacity;
  const ttl = title ?? data.groupTitle;

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await adminApi.saveSettings({ groupCapacity: cap, groupTitle: ttl });
      setMsg({ kind: 'success', text: 'Saqlandi' });
    } catch (err) {
      setMsg({ kind: 'error', text: errMsg(err) });
    }
  }

  return (
    <form onSubmit={save} className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4">
      <div className="font-semibold text-indigo-950">👥 O‘quvchilar ochadigan guruh</div>
      <div className="grid gap-3 sm:grid-cols-[1fr_10rem]">
        <Field label="Guruh nomi">
          <input className={inputClass} value={ttl} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
        </Field>
        <Field label="Sig‘im (2–50)">
          <input type="number" min={2} max={50} className={inputClass} value={cap} onChange={(e) => setCapacity(Number(e.target.value))} required />
        </Field>
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <Button type="submit">Saqlash</Button>
    </form>
  );
}

function GroupsTab() {
  const { data, error, reload } = useLoader(() => adminApi.lessons(), []);
  const [editing, setEditing] = useState<AdminLesson | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function cancel(l: AdminLesson) {
    if (!confirm(`"${l.title}" guruh darsini bekor qilasizmi? ${l.booked} ta bron ham bekor qilinadi.`)) return;
    try {
      await adminApi.cancelLesson(l.id);
      setMsg('Guruh darsi bekor qilindi');
      reload();
    } catch (e) {
      setMsg(errMsg(e));
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-500">Guruhni «Jadval» bo‘limida bo‘sh slotni bosib yaratasiz. O‘quvchilar ham bo‘sh vaqtda «Guruh» ni tanlab guruh ocha oladi — quyidagi sozlama bilan.</p>
      <GroupDefaultsForm />
      {msg && <Alert kind="info">{msg}</Alert>}
      {error && <Alert>{error}</Alert>}
      {data?.lessons.length === 0 && <p className="py-8 text-center text-stone-500">Kelgusi guruh darslari yo‘q</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {data?.lessons.map((l) => (
          <li key={l.id} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{l.title}</div>
                <div className="text-sm text-stone-600">{formatFull(l.startsAt)} <span className="text-xs text-stone-400">· Seul {formatTimeSeoul(l.startsAt)}</span></div>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${l.booked >= l.capacity ? 'bg-stone-200' : 'bg-indigo-100 text-indigo-800'}`}>
                {l.booked}/{l.capacity}
              </span>
            </div>
            {l.participants.length > 0 && (
              <ol className="allow-select mt-3 list-decimal space-y-0.5 pl-5 text-sm">
                {l.participants.map((p) => (
                  <li key={p.id}>
                    {p.name} —{' '}
                    <a href={`tel:${p.phone}`} className="text-brand-700">
                      {p.phone}
                    </a>
                  </li>
                ))}
              </ol>
            )}
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" onClick={() => setEditing(l)}>
                Tahrirlash
              </Button>
              <Button variant="danger" onClick={() => cancel(l)}>
                Bekor qilish
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {editing && <EditGroupDialog lesson={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
}

function EditGroupDialog({ lesson, onClose, onSaved }: { lesson: AdminLesson; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(lesson.title);
  const [capacity, setCapacity] = useState(lesson.capacity);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await adminApi.updateLesson(lesson.id, { title, capacity });
      onSaved();
      onClose();
    } catch (err) {
      setError(errMsg(err));
    }
  }
  return (
    <Modal open onClose={onClose} title="Guruhni tahrirlash">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Guruh nomi">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required />
        </Field>
        <Field label={`Sig‘im (hozir yozilgan: ${lesson.booked})`}>
          <input type="number" min={Math.max(2, lesson.booked)} max={50} className={inputClass} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" className="w-full">
          Saqlash
        </Button>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- Ish vaqti va tanaffuslar
function HoursTab() {
  const { data, error, reload } = useLoader(() => adminApi.config(), []);
  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <RulesEditor
        key={`a${JSON.stringify(data.availability)}`}
        title="Haftalik ish vaqti"
        hint="Har bir oraliq 60 daqiqalik darslarga bo‘linadi."
        initial={data.availability}
        save={adminApi.putAvailability}
        onSaved={reload}
      />
      <RulesEditor
        key={`b${JSON.stringify(data.breaks)}`}
        title="Tanaffuslar"
        hint="Tanaffusga to‘g‘ri kelgan darslar jadvaldan olib tashlanadi."
        initial={data.breaks}
        save={adminApi.putBreaks}
        onSaved={reload}
        withLabel
      />
    </div>
  );
}

function RulesEditor({
  title,
  hint,
  initial,
  save,
  onSaved,
  withLabel,
}: {
  title: string;
  hint: string;
  initial: Rule[];
  save: (r: Rule[]) => Promise<unknown>;
  onSaved: () => void;
  withLabel?: boolean;
}) {
  const [rules, setRules] = useState<Rule[]>(initial);
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const update = (i: number, patch: Partial<Rule>) => setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function submit() {
    setMsg(null);
    try {
      await save(rules);
      setMsg({ kind: 'success', text: 'Saqlandi' });
      onSaved();
    } catch (e) {
      setMsg({ kind: 'error', text: errMsg(e) });
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-stone-500">{hint}</p>
      </div>
      {WEEKDAYS.map((wd, weekday) => {
        const items = rules.map((r, i) => [r, i] as const).filter(([r]) => r.weekday === weekday);
        return (
          <div key={wd} className="border-t border-stone-100 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium">{wd}</span>
              <button
                type="button"
                className="text-sm text-brand-700 hover:underline"
                onClick={() => setRules([...rules, { weekday, startMin: 9 * 60, endMin: withLabel ? 13 * 60 : 18 * 60, label: withLabel ? 'Tanaffus' : undefined }])}
              >
                + qo‘shish
              </button>
            </div>
            {items.length === 0 && <p className="text-xs text-stone-400">{withLabel ? 'Tanaffus yo‘q' : 'Dam olish kuni'}</p>}
            {items.map(([r, i]) => (
              <div key={i} className="mb-2 flex flex-wrap items-center gap-2">
                <input type="time" step={900} className={`${inputClass} w-28`} value={minutesToHHMM(r.startMin)} onChange={(e) => update(i, { startMin: hhmmToMinutes(e.target.value) })} />
                <span>–</span>
                <input
                  type="time"
                  step={900}
                  className={`${inputClass} w-28`}
                  value={minutesToHHMM(r.endMin % 1440)}
                  onChange={(e) => update(i, { endMin: hhmmToMinutes(e.target.value) || 1440 })}
                />
                {withLabel && (
                  <input className={`${inputClass} w-32 flex-1`} value={r.label ?? ''} placeholder="Izoh" onChange={(e) => update(i, { label: e.target.value })} maxLength={60} />
                )}
                <button type="button" onClick={() => setRules(rules.filter((_, j) => j !== i))} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="O‘chirish">
                  ✕
                </button>
              </div>
            ))}
          </div>
        );
      })}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <Button onClick={submit} className="w-full">
        Saqlash
      </Button>
    </section>
  );
}

// ---------------------------------------------------------------- Dam olish kunlari
function DaysOffTab() {
  const { data, error, reload } = useLoader<ScheduleConfig>(() => adminApi.config(), []);
  const [date, setDate] = useState(todayTashkent());
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      await adminApi.addDayOff(date, reason || undefined);
      setReason('');
      setMsg(null);
      reload();
    } catch (err) {
      setMsg(errMsg(err));
    }
  }

  return (
    <div className="max-w-xl space-y-4">
      <form onSubmit={add} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">Dam olish kuni qo‘shish</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Sana">
            <input type="date" className={inputClass} value={date} min={todayTashkent()} onChange={(e) => setDate(e.target.value)} required />
          </Field>
          <Field label="Sabab (ixtiyoriy)">
            <input className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={100} />
          </Field>
        </div>
        <p className="text-xs text-stone-500">Diqqat: shu kundagi mavjud bronlar avtomatik bekor qilinmaydi — ularni «Bronlar» bo‘limida tekshiring.</p>
        {msg && <Alert>{msg}</Alert>}
        <Button type="submit">Qo‘shish</Button>
      </form>
      {error && <Alert>{error}</Alert>}
      <ul className="space-y-2">
        {data?.daysOff.map((d) => (
          <li key={d.date} className="flex items-center justify-between rounded-xl border bg-white p-3">
            <div>
              <div className="font-medium">{dayLabel(d.date, (new Date(d.date).getUTCDay() + 6) % 7)}</div>
              {d.reason && <div className="text-sm text-stone-500">{d.reason}</div>}
            </div>
            <Button
              variant="ghost"
              onClick={async () => {
                await adminApi.removeDayOff(d.date);
                reload();
              }}
            >
              O‘chirish
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- Telegram
function TelegramTab() {
  const [res, setRes] = useState<{ configured: boolean; sent: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="max-w-xl space-y-4 rounded-2xl border border-stone-200 bg-white p-4">
      <h2 className="font-semibold">Telegram bildirishnomalari</h2>
      <p className="text-sm text-stone-600">
        Har bir yangi bron haqida xabar Telegram’ga yuboriladi. Bot tokeni va chat ID Cloudflare secret’larida saqlanadi (README’ga qarang).
      </p>
      <Button
        onClick={async () => {
          setError(null);
          try {
            setRes(await adminApi.telegramTest());
          } catch (e) {
            setError(errMsg(e));
          }
        }}
      >
        Test xabar yuborish
      </Button>
      {error && <Alert>{error}</Alert>}
      {res && !res.configured && <Alert>Telegram sozlanmagan: TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID secret’larini qo‘shing.</Alert>}
      {res?.configured && (res.sent ? <Alert kind="success">Test xabar yuborildi ✓</Alert> : <Alert>Yuborib bo‘lmadi — token va chat ID ni tekshiring.</Alert>)}
      <ChatIdFinder />
    </div>
  );
}

function ChatIdFinder() {
  const [data, setData] = useState<Awaited<ReturnType<typeof adminApi.telegramChats>> | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-3 border-t border-stone-100 pt-4">
      <h3 className="text-sm font-semibold">Chat ID ni topish</h3>
      <p className="text-sm text-stone-600">Avval botingizga Telegram’da istalgan xabar yozing, keyin tugmani bosing.</p>
      <Button
        variant="secondary"
        onClick={async () => {
          setError(null);
          try {
            setData(await adminApi.telegramChats());
          } catch (e) {
            setError(errMsg(e));
          }
        }}
      >
        Chat ID ni topish
      </Button>
      {error && <Alert>{error}</Alert>}
      {data && !data.tokenConfigured && <Alert>Avval TELEGRAM_BOT_TOKEN secret’ini qo‘shing.</Alert>}
      {data?.tokenConfigured && data.chats.length === 0 && <Alert kind="info">Hech kim yozmagan. Botga xabar yozib, qayta bosing.</Alert>}
      {data && data.chats.length > 0 && (
        <ul className="space-y-2">
          {data.chats.map((ch) => (
            <li key={ch.id} className="rounded-xl bg-stone-50 p-3 text-sm">
              <div className="font-medium">
                {ch.name || 'Nomsiz'} {ch.username && <span className="text-stone-500">@{ch.username}</span>}
              </div>
              <div>
                Chat ID: <code className="allow-select rounded bg-white px-1.5 py-0.5 font-mono">{ch.id}</code>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && data.chats.length > 0 && (
        <p className="text-xs text-stone-500">
          Terminalda: <code className="font-mono">npx wrangler secret put TELEGRAM_CHAT_ID</code> va yuqoridagi raqamni kiriting.
        </p>
      )}
    </div>
  );
}
