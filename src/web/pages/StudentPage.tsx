import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { HelpButton, HowToGuide, guideSeen } from '../components/HowToGuide';
import { MonthCalendar, addMonths, isBookable, monthGrid, summarizeDay, type DaySummary } from '../components/MonthCalendar';
import { WelcomeQuote } from '../components/Quote';
import { RotatingBackground } from '../components/RotatingBackground';
import { Alert, BrandHome, Button, Field, Modal, SiteFooter, inputClass, slotClasses, slotLabel } from '../components/ui';
import { STUDENT_BACKGROUNDS } from '../lib/backgrounds';
import { canSpeak, speakKorean, wordOfDay } from '../lib/korean';
import { ApiError, BOOKING_HORIZON_DAYS, publicApi, type Booking, type Day, type Slot } from '../lib/api';
import { randomQuote } from '../lib/quotes';
import { WEEKDAYS, addDays, formatDayMonth, formatTime, seoulParts, todayTashkent, weekdayOf } from '../lib/time';
import { DualTime, Flag, LiveClocks, formatTimeSeoul } from '../components/TimeZones';

const HORIZON_DAYS = BOOKING_HORIZON_DAYS;
const WELCOME_KEY = 'ziya:welcome-seen';

function welcomeSeen(): boolean {
  try {
    return sessionStorage.getItem(WELCOME_KEY) === '1';
  } catch {
    return false;
  }
}

export default function StudentPage() {
  // Har bir yangi tashrifda (brauzer sessiyasida bir marta) avval hikmatli so'z ko'rsatiladi
  const [quote] = useState(randomQuote);
  const [showWelcome, setShowWelcome] = useState(() => !welcomeSeen());
  // Yo'riqnoma: birinchi marta kirganda hikmatdan keyin avtomatik, keyin «?» tugmasi bilan
  const [showGuide, setShowGuide] = useState(() => welcomeSeen() && !guideSeen());
  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(WELCOME_KEY, '1');
    } catch {
      /* private rejim */
    }
    setShowWelcome(false);
    if (!guideSeen()) setShowGuide(true);
  }, []);
  const today = useMemo(todayTashkent, []);
  const lastDate = addDays(today, HORIZON_DAYS);
  const firstMonth = today.slice(0, 7);
  const lastMonth = lastDate.slice(0, 7);
  const [month, setMonth] = useState(firstMonth);
  const [days, setDays] = useState<Map<string, Day> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Eskirgan javob yangi oyning ustiga yozilib qolmasligi uchun
  const requestId = useRef(0);
  const autoAdvance = useRef(true);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setError(null);
    const grid = monthGrid(month);
    const from = grid.start < today ? today : grid.start;
    const to = grid.end > lastDate ? lastDate : grid.end;
    if (from > to) {
      setDays(new Map());
      return;
    }
    const count = Math.round((Date.parse(to) - Date.parse(from)) / 86400_000) + 1;
    try {
      const res = await publicApi.schedule(from, count);
      if (id === requestId.current) setDays(new Map(res.days.map((d) => [d.date, d])));
    } catch (e) {
      if (id === requestId.current) setError(e instanceof ApiError ? e.message : 'Jadvalni yuklab bo‘lmadi');
    }
  }, [month, today, lastDate]);

  useEffect(() => {
    setDays(null);
    load();
  }, [load]);

  // Oy yuklangach: tanlangan kun bo'lmasa — bugun (agar bo'sh vaqt bo'lsa) yoki oydagi birinchi bo'sh kun
  useEffect(() => {
    if (!days) return;
    const { dates } = monthGrid(month);
    if (activeDay && dates.includes(activeDay)) return;
    const open = dates.filter((d) => d >= today && d <= lastDate);
    const inMonth = open.filter((d) => d.startsWith(month));
    const kind = (d: string) => summarizeDay(d, days.get(d), today, lastDate).kind;
    // Birinchi ochilishda joriy oyda yozilish mumkin bo'lgan kun qolmagan bo'lsa — keyingi oyni ochamiz
    if (autoAdvance.current) {
      autoAdvance.current = false;
      if (month === firstMonth && month < lastMonth && !inMonth.some((d) => isBookable(kind(d)))) {
        setMonth(addMonths(month, 1));
        return;
      }
    }
    // Oy oxiri bo'lsa (masalan, 30-noyabr), keyingi oyning to'rdagi birinchi kunlari ham hisobga olinadi
    const pick = inMonth.find((d) => isBookable(kind(d))) ?? open.find((d) => isBookable(kind(d))) ?? inMonth[0] ?? null;
    setActiveDay(pick);
  }, [days, month, activeDay, today, lastDate, firstMonth, lastMonth]);

  const selectDay = (date: string) => {
    setActiveDay(date);
    // Telefonda kalendar ekranni egallaydi — tanlangan kun vaqtlari ko'rinadigan joyga silliq tushamiz
    requestAnimationFrame(() => {
      const el = panelRef.current;
      if (!el || window.innerWidth >= 1024) return;
      if (el.getBoundingClientRect().top > window.innerHeight * 0.55) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const goMonth = (m: string) => {
    autoAdvance.current = false;
    setMonth(m);
    setActiveDay(null);
  };

  const activeData = activeDay ? days?.get(activeDay) : undefined;
  const activeSummary = activeDay ? summarizeDay(activeDay, activeData, today, lastDate) : null;
  const nextFree = useMemo(() => {
    if (!days || !activeDay) return null;
    return [...days.keys()].sort().find((d) => d > activeDay && isBookable(summarizeDay(d, days.get(d), today, lastDate).kind)) ?? null;
  }, [days, activeDay, today, lastDate]);

  return (
    <>
    <RotatingBackground images={STUDENT_BACKGROUNDS} />
    {showWelcome && <WelcomeQuote quote={quote} onEnter={enter} />}
    <HowToGuide open={showGuide && !showWelcome} onClose={() => setShowGuide(false)} />
    <div className="relative z-10 mx-auto min-h-dvh max-w-6xl px-4 pb-16">
      <header className="flex items-center justify-between gap-2 py-5">
        <BrandHome
          subtitle="Koreys tili onlayn darslari"
          onHome={() => {
            setSelected(null);
            goMonth(firstMonth);
            autoAdvance.current = true;
          }}
        />
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="/organish"
            aria-label="O‘rganish"
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl bg-amber-300 px-3 text-sm font-semibold text-stone-900 shadow-lg shadow-black/20 transition hover:bg-amber-200"
          >
            <span aria-hidden="true">🎮</span>
            <span className="max-[419px]:hidden">O‘rganish</span>
          </a>
          <HelpButton onClick={() => setShowGuide(true)} />
        </div>
      </header>

      <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_20rem]">
        <section className="rounded-3xl bg-black/30 p-6 text-white shadow-2xl shadow-black/20 ring-1 ring-white/15 backdrop-blur-md sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">Yangi tilga eshik</p>
          <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Darsga yoziling</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
            Bo‘sh vaqtni tanlang va <b>individual</b> yoki <b>guruh</b> darsini belgilang. Har bir dars 60 daqiqa. Vaqtlar O‘zbekiston va Janubiy Koreya
            soatida ko‘rsatiladi.
          </p>
          <LiveClocks className="mt-4" />
        </section>
        <WordOfDayCard date={today} />
      </div>

      {error && (
        <div className="mb-4 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="glass" onClick={load}>
            Qayta urinish
          </Button>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,25rem)_1fr]">
        <div className="lg:sticky lg:top-4">
          <MonthCalendar
            month={month}
            days={days}
            today={today}
            lastDate={lastDate}
            selected={activeDay}
            onSelect={selectDay}
            canPrev={month > firstMonth}
            canNext={month < lastMonth}
            onPrev={() => goMonth(addMonths(month, -1))}
            onNext={() => goMonth(addMonths(month, 1))}
            onToday={() => goMonth(firstMonth)}
          />
        </div>

        <div ref={panelRef} className="scroll-mt-4">
          <DayPanel
            date={activeDay}
            day={activeData}
            summary={activeSummary}
            loading={!days && !error}
            nextFree={nextFree}
            canNextMonth={month < lastMonth}
            onNextFree={selectDay}
            onNextMonth={() => goMonth(addMonths(month, 1))}
            onPick={setSelected}
          />
        </div>
      </div>

      <BookingDialog slot={selected} onClose={() => setSelected(null)} onBooked={load} />

      <SiteFooter />
    </div>
    </>
  );
}

/** Tanlangan kunning vaqtlari (kalendar ostida / yonida). */
function DayPanel({
  date,
  day,
  summary,
  loading,
  nextFree,
  canNextMonth,
  onNextFree,
  onNextMonth,
  onPick,
}: {
  date: string | null;
  day: Day | undefined;
  summary: DaySummary | null;
  loading: boolean;
  nextFree: string | null;
  canNextMonth: boolean;
  onNextFree: (date: string) => void;
  onNextMonth: () => void;
  onPick: (s: Slot) => void;
}) {
  const card = 'rounded-3xl bg-white/95 p-4 shadow-2xl shadow-black/25 ring-1 ring-white/40 backdrop-blur sm:p-5';

  if (loading || (date && !day && summary?.kind === 'loading')) {
    return (
      <section className={card} aria-busy="true" aria-label="Yuklanmoqda">
        <div className="h-6 w-48 animate-pulse rounded-lg bg-stone-200" />
        <div className="mt-2 h-4 w-32 animate-pulse rounded-lg bg-stone-100" />
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-[5.5rem] animate-pulse rounded-2xl bg-stone-100" />
          ))}
        </div>
      </section>
    );
  }

  if (!date || !summary) {
    return (
      <section className={`${card} text-center`}>
        <div className="text-4xl" aria-hidden="true">
          🗓️
        </div>
        <p className="mt-2 font-semibold">Bu oyda yozilish mumkin bo‘lgan kun yo‘q</p>
        {canNextMonth && (
          <Button className="mt-4" onClick={onNextMonth}>
            Keyingi oyga o‘tish →
          </Button>
        )}
      </section>
    );
  }

  const slots = day?.slots ?? [];
  const bookable = summary.kind === 'free' || summary.kind === 'group';
  const empty = {
    off: ['🌿', 'Dam olish kuni', 'Bu kuni dars o‘tilmaydi.'],
    full: ['🔒', 'Bu kun to‘liq band', 'Hamma vaqtlar band qilingan.'],
    past: ['⌛', 'Bu kunning vaqtlari o‘tib ketgan', ''],
  } as const;
  const emptyInfo = !bookable && summary.kind in empty ? empty[summary.kind as keyof typeof empty] : null;

  return (
    <section className={card} aria-live="polite">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">{WEEKDAYS[weekdayOf(date)]}</p>
          <h2 className="text-2xl font-bold tracking-tight text-stone-900">{formatDayMonth(date)}</h2>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs font-medium">
          {summary.free > 0 && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 ring-1 ring-emerald-200">{summary.free} ta bo‘sh vaqt</span>}
          {summary.seats > 0 && <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-800 ring-1 ring-indigo-200">Guruhda {summary.seats} joy</span>}
        </div>
      </header>

      {bookable && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-stone-50 px-3 py-2 text-xs text-stone-600">
          <span className="inline-flex items-center gap-1.5">
            <Flag country="uz" /> <b className="text-stone-900">katta</b> — Toshkent vaqti
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Flag country="kr" /> <b className="text-stone-900">kichik</b> — Seul vaqti (+4 soat)
          </span>
        </p>
      )}

      {emptyInfo ? (
        <div className="mt-4 rounded-2xl bg-stone-50 px-4 py-8 text-center">
          <div className="text-4xl" aria-hidden="true">
            {emptyInfo[0]}
          </div>
          <p className="mt-2 font-semibold text-stone-800">{emptyInfo[1]}</p>
          {emptyInfo[2] && <p className="mt-1 text-sm text-stone-500">{emptyInfo[2]}</p>}
          {nextFree ? (
            <Button className="mt-4" onClick={() => onNextFree(nextFree)}>
              Eng yaqin bo‘sh kun: {formatDayMonth(nextFree)} →
            </Button>
          ) : (
            canNextMonth && (
              <Button className="mt-4" variant="secondary" onClick={onNextMonth}>
                Keyingi oyga o‘tish →
              </Button>
            )
          )}
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
          {slots.map((s) => {
            const clickable = s.status === 'free' || s.status === 'group';
            return (
              <li key={s.startsAt}>
                <button
                  disabled={!clickable}
                  onClick={() => onPick(s)}
                  aria-label={`Toshkent ${formatTime(s.startsAt)}, Seul ${formatTimeSeoul(s.startsAt)} — ${slotLabel(s)}`}
                  className={`flex h-full w-full flex-col items-start rounded-2xl border-2 px-3 py-2.5 text-left transition active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${slotClasses(s)}`}
                >
                  <span className="flex items-center gap-1.5 text-lg font-bold tabular-nums leading-tight">
                    <Flag country="uz" className="h-2.5 w-[15px]" />
                    {formatTime(s.startsAt)}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs tabular-nums opacity-80">
                    <Flag country="kr" className="h-2.5 w-[15px]" />
                    {formatTimeSeoul(s.startsAt, false)}
                    {seoulParts(s.startsAt).date !== date && <span className="text-[10px]">+1 kun</span>}
                  </span>
                  <span className="mt-1 text-xs font-medium">{slotLabel(s)}</span>
                  {s.group && s.status === 'group' && <span className="line-clamp-1 text-xs opacity-80">{s.group.title}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function WordOfDayCard({ date }: { date: string }) {
  const word = wordOfDay(date);
  return (
    <section className="flex flex-col rounded-3xl bg-black/30 p-6 text-white shadow-2xl shadow-black/20 ring-1 ring-white/15 backdrop-blur-md">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">Bugungi so‘z</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <span lang="ko" className="break-keep text-3xl font-semibold">
          {word.ko}
        </span>
        {canSpeak() && (
          <button
            onClick={() => speakKorean(word.ko)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg ring-1 ring-white/25 hover:bg-white/25"
            aria-label={`Tinglash: ${word.ko}`}
          >
            🔊
          </button>
        )}
      </div>
      <p className="text-sm text-white/60">{word.rr}</p>
      <p className="mt-1 text-lg font-medium text-amber-100">{word.uz}</p>
      <a href="/organish" className="mt-auto pt-4 text-sm font-medium text-white/80 underline-offset-4 hover:text-white hover:underline">
        Ko‘proq so‘z o‘rganish →
      </a>
    </section>
  );
}

type LessonChoice = 'individual' | 'group';

const COUNTRIES = [
  { id: 'uz', code: '+998', label: 'O‘zbekiston', placeholder: '90 123 45 67' },
  { id: 'kr', code: '+82', label: 'Koreya', placeholder: '10 1234 5678' },
] as const;

function BookingDialog({ slot, onClose, onBooked }: { slot: Slot | null; onClose: () => void; onBooked: () => void }) {
  const [name, setName] = useState('');
  const [country, setCountry] = useState<'uz' | 'kr'>('uz');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [choice, setChoice] = useState<LessonChoice>('individual');
  const [website, setWebsite] = useState(''); // honeypot
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Booking | null>(null);

  useEffect(() => {
    if (slot) {
      setError(null);
      setDone(null);
      setChoice('individual');
    }
  }, [slot]);

  const close = useCallback(() => {
    if (done) onBooked();
    onClose();
  }, [done, onBooked, onClose]);

  if (!slot) return null;
  const existingGroup = slot.status === 'group';
  const type: LessonChoice = existingGroup ? 'group' : choice;
  const cc = COUNTRIES.find((c) => c.id === country)!;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setError(null);
    const local = phoneLocal.replace(/\D/g, '').replace(/^0/, '');
    if (name.trim().length < 2) return setError('Ismingizni kiriting');
    if (local.length < 8) return setError('Telefon raqamingizni to‘liq kiriting');
    const phone = `${cc.code} ${local}`;
    const payload = { name, phone, website: website || undefined };
    setBusy(true);
    try {
      const res = existingGroup
        ? await publicApi.joinGroup({ lessonId: slot.group!.id, ...payload })
        : choice === 'group'
          ? await publicApi.openGroup({ startsAt: slot.startsAt, ...payload })
          : await publicApi.bookIndividual({ startsAt: slot.startsAt, ...payload });
      setDone(res.booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Xatolik yuz berdi');
      if (err instanceof ApiError && err.status === 409) onBooked();
    } finally {
      setBusy(false);
    }
  }

  const title = done ? 'Bron tasdiqlandi' : existingGroup ? 'Guruhga qo‘shilish' : 'Darsga yozilish';

  return (
    <Modal open onClose={close} title={title}>
      {done ? (
        <div className="space-y-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
          <p className="text-stone-700">
            {done.type === 'group' && !existingGroup
              ? 'Guruh darsiga yozildingiz! Boshqa o‘quvchilar ham shu guruhga qo‘shilishi mumkin. O‘qituvchi siz bilan bog‘lanadi.'
              : 'Siz muvaffaqiyatli yozildingiz! O‘qituvchi siz bilan bog‘lanadi.'}
          </p>
          <dl className="space-y-3 rounded-xl bg-stone-50 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Dars turi</dt>
              <dd className="text-right font-medium">{done.type === 'group' ? `👥 Guruh: ${done.title}` : '👤 Individual'}</dd>
            </div>
            <div>
              <dt className="mb-1 text-stone-500">Vaqt</dt>
              <dd className="font-medium">
                <DualTime startsAt={done.startsAt} endsAt={done.endsAt} />
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Bron raqami</dt>
              <dd className="font-medium">#{done.id}</dd>
            </div>
          </dl>
          <p className="text-xs text-stone-500">📸 Bu oynani skrinshot qilib qo‘yishingiz mumkin.</p>
          <Button className="w-full" onClick={close}>
            Yopish
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="rounded-xl bg-stone-50 p-4 text-sm font-medium">
            <DualTime startsAt={slot.startsAt} endsAt={slot.endsAt} />
          </div>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-stone-700">Dars turi</legend>
            {existingGroup ? (
              <div className="rounded-xl border-2 border-indigo-400 bg-indigo-50 p-3 text-sm">
                <div className="font-semibold text-indigo-900">👥 Guruh darsi — {slot.group!.title}</div>
                <div className="text-indigo-800/80">
                  {slot.group!.remaining} ta joy qoldi · bu vaqtda guruh ochilgan, siz unga qo‘shilasiz
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2" role="radiogroup">
                {(
                  [
                    ['individual', '👤', 'Individual', 'Faqat siz va o‘qituvchi'],
                    ['group', '👥', 'Guruh', 'Boshqalar ham qo‘shila oladi'],
                  ] as const
                ).map(([id, icon, label, hint]) => {
                  const active = choice === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setChoice(id)}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        active
                          ? id === 'group'
                            ? 'border-indigo-500 bg-indigo-50'
                            : 'border-brand-600 bg-brand-50'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl" aria-hidden="true">
                          {icon}
                        </span>
                        <span
                          className={`h-4 w-4 rounded-full border-2 ${active ? (id === 'group' ? 'border-indigo-500 bg-indigo-500' : 'border-brand-600 bg-brand-600') : 'border-stone-300'}`}
                        />
                      </div>
                      <div className="mt-1 font-semibold">{label}</div>
                      <div className="text-xs text-stone-500">{hint}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </fieldset>

          <Field label="Ismingiz">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required />
          </Field>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Telefon raqamingiz</span>
            <div className="flex gap-2">
              <div className="flex shrink-0 overflow-hidden rounded-xl border border-stone-300" role="radiogroup" aria-label="Davlat kodi">
                {COUNTRIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={country === c.id}
                    aria-label={`${c.label} ${c.code}`}
                    onClick={() => setCountry(c.id)}
                    className={`flex min-h-11 items-center gap-1.5 px-2.5 text-sm font-medium transition ${country === c.id ? 'bg-brand-700 text-white' : 'bg-white text-stone-600'}`}
                  >
                    <Flag country={c.id} />
                    {c.code}
                  </button>
                ))}
              </div>
              <input
                className={`${inputClass} min-w-0`}
                value={phoneLocal}
                onChange={(e) => setPhoneLocal(e.target.value)}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                maxLength={16}
                placeholder={cc.placeholder}
                aria-label="Telefon raqami"
                required
              />
            </div>
          </div>

          {/* Botlar uchun tuzoq — odamlarga ko'rinmaydi */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
            aria-hidden="true"
          />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Saqlanmoqda…' : type === 'group' ? 'Guruhga yozilish' : 'Individual darsga yozilish'}
          </Button>
          <p className="text-center text-xs text-stone-500">🔒 Ma’lumotlaringiz faqat o‘qituvchiga ko‘rinadi.</p>
        </form>
      )}
    </Modal>
  );
}
