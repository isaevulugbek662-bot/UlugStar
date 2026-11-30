import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { HelpButton, HowToGuide, guideSeen } from '../components/HowToGuide';
import { WelcomeQuote } from '../components/Quote';
import { RotatingBackground } from '../components/RotatingBackground';
import { Alert, BrandHome, Button, Field, Legend, Modal, SiteFooter, WeekNav, dayLabel, inputClass, slotClasses, slotLabel } from '../components/ui';
import { STUDENT_BACKGROUNDS } from '../lib/backgrounds';
import { canSpeak, speakKorean, wordOfDay } from '../lib/korean';
import { ApiError, publicApi, type Booking, type Day, type Slot } from '../lib/api';
import { randomQuote } from '../lib/quotes';
import { addDays, formatFull, formatTime, mondayOf, todayTashkent } from '../lib/time';

const HORIZON_DAYS = 60;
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
  const firstWeek = mondayOf(today);
  const [weekStart, setWeekStart] = useState(firstWeek);
  const [days, setDays] = useState<Day[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [activeDay, setActiveDay] = useState<string>(today);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await publicApi.schedule(weekStart, 7);
      setDays(res.days);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Jadvalni yuklab bo‘lmadi');
    }
  }, [weekStart]);

  useEffect(() => {
    setDays(null);
    load();
  }, [load]);

  // Mobil ko'rinishda tanlangan kun hafta ichida bo'lsin
  useEffect(() => {
    if (activeDay < weekStart || activeDay > addDays(weekStart, 6)) setActiveDay(weekStart < today ? today : weekStart);
  }, [weekStart, today, activeDay]);

  const canNext = addDays(weekStart, 7) <= addDays(today, HORIZON_DAYS);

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
            setWeekStart(firstWeek);
            setActiveDay(today);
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
            Bo‘sh vaqtni tanlang — individual dars yoki ochiq guruhga qo‘shiling. Har bir dars 60 daqiqa. Vaqtlar Toshkent vaqti bo‘yicha.
          </p>
        </section>
        <WordOfDayCard date={today} />
      </div>

      <div className="sticky top-0 z-20 -mx-4 space-y-3 border-b border-white/10 bg-stone-950/55 px-4 py-3 backdrop-blur-md sm:rounded-b-2xl">
        <WeekNav
          onDark
          weekStart={weekStart}
          canPrev={weekStart > firstWeek}
          canNext={canNext}
          onPrev={() => setWeekStart(addDays(weekStart, -7))}
          onNext={() => setWeekStart(addDays(weekStart, 7))}
        />
        <Legend onDark />
      </div>

      {error && (
        <div className="mt-4 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="glass" onClick={load}>
            Qayta urinish
          </Button>
        </div>
      )}

      {!days && !error && <ScheduleSkeleton />}

      {days && (
        <>
          {/* Mobil: kun tanlash */}
          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
            {days.map((d) => {
              const free = d.slots.filter((s) => s.status === 'free' || s.status === 'group').length;
              const active = d.date === activeDay;
              return (
                <button
                  key={d.date}
                  onClick={() => setActiveDay(d.date)}
                  className={`flex min-w-16 shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-sm shadow-sm ${
                    active ? 'border-brand-600 bg-brand-700 text-white' : 'border-white/40 bg-white/90 backdrop-blur'
                  }`}
                >
                  <span className="font-medium">{dayLabel(d.date, d.weekday, true).split(',')[0]}</span>
                  <span className={active ? 'text-brand-100' : 'text-stone-500'}>{d.date.slice(8)}</span>
                  <span className={`mt-1 h-1.5 w-1.5 rounded-full ${free ? (active ? 'bg-white' : 'bg-brand-600') : 'bg-transparent'}`} />
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-7 lg:gap-2">
            {days.map((d) => (
              <DayColumn key={d.date} day={d} hiddenOnMobile={d.date !== activeDay} onPick={setSelected} />
            ))}
          </div>
        </>
      )}

      <BookingDialog slot={selected} onClose={() => setSelected(null)} onBooked={load} />

      <SiteFooter />
    </div>
    </>
  );
}

function DayColumn({ day, hiddenOnMobile, onPick }: { day: Day; hiddenOnMobile: boolean; onPick: (s: Slot) => void }) {
  return (
    <section className={`${hiddenOnMobile ? 'hidden lg:block' : ''} rounded-2xl border border-white/50 bg-white/95 p-3 shadow-xl shadow-black/20 backdrop-blur`}>
      <h3 className="mb-3 text-sm font-semibold">
        <span className="lg:hidden">{dayLabel(day.date, day.weekday)}</span>
        <span className="hidden lg:inline">{dayLabel(day.date, day.weekday, true)}</span>
      </h3>
      {day.dayOff || day.slots.length === 0 ? (
        <p className="rounded-xl bg-stone-50 px-3 py-6 text-center text-sm text-stone-500">{day.dayOff ? 'Dam olish kuni' : 'Dars yo‘q'}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
          {day.slots.map((s) => {
            const clickable = s.status === 'free' || s.status === 'group';
            return (
              <li key={s.startsAt}>
                <button
                  disabled={!clickable}
                  onClick={() => onPick(s)}
                  aria-label={`${formatTime(s.startsAt)} — ${slotLabel(s)}`}
                  className={`flex w-full flex-col items-start rounded-xl border px-3 py-2 text-left transition disabled:cursor-not-allowed ${slotClasses(s)}`}
                >
                  <span className="text-base font-semibold tabular-nums">{formatTime(s.startsAt)}</span>
                  <span className="text-xs">{slotLabel(s)}</span>
                  {s.group && s.status === 'group' && <span className="mt-0.5 line-clamp-1 text-xs opacity-80">{s.group.title}</span>}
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

function ScheduleSkeleton() {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-7 lg:gap-2" aria-busy="true" aria-label="Yuklanmoqda">
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className={`${i > 0 ? 'hidden lg:block' : ''} h-64 animate-pulse rounded-2xl bg-white/20`} />
      ))}
    </div>
  );
}

function BookingDialog({ slot, onClose, onBooked }: { slot: Slot | null; onClose: () => void; onBooked: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [website, setWebsite] = useState(''); // honeypot
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Booking | null>(null);

  useEffect(() => {
    if (slot) {
      setError(null);
      setDone(null);
    }
  }, [slot]);

  const close = useCallback(() => {
    if (done) onBooked();
    onClose();
  }, [done, onBooked, onClose]);

  if (!slot) return null;
  const isGroup = slot.status === 'group';

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setError(null);
    if (name.trim().length < 2) return setError('Ismingizni kiriting');
    if (phone.replace(/\D/g, '').length < 9) return setError('Telefon raqamingizni to‘liq kiriting');
    setBusy(true);
    try {
      const res = isGroup
        ? await publicApi.joinGroup({ lessonId: slot.group!.id, name, phone, website: website || undefined })
        : await publicApi.bookIndividual({ startsAt: slot.startsAt, name, phone, website: website || undefined });
      setDone(res.booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Xatolik yuz berdi');
      if (err instanceof ApiError && err.status === 409) onBooked();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={close} title={done ? 'Bron tasdiqlandi' : isGroup ? 'Guruhga qo‘shilish' : 'Individual darsga yozilish'}>
      {done ? (
        <div className="space-y-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div>
          <p className="text-stone-700">
            Siz muvaffaqiyatli yozildingiz! O‘qituvchi siz bilan bog‘lanadi.
          </p>
          <dl className="space-y-2 rounded-xl bg-stone-50 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Dars</dt>
              <dd className="text-right font-medium">{done.type === 'group' ? `Guruh: ${done.title}` : 'Individual'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Vaqt</dt>
              <dd className="text-right font-medium">
                {formatFull(done.startsAt)}–{formatTime(done.endsAt)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">Bron raqami</dt>
              <dd className="font-medium">#{done.id}</dd>
            </div>
          </dl>
          <Button className="w-full" onClick={close}>
            Yopish
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="rounded-xl bg-stone-50 p-4 text-sm">
            <div className="font-medium">
              {formatFull(slot.startsAt)}–{formatTime(slot.endsAt)}
            </div>
            <div className="text-stone-500">
              {isGroup ? `${slot.group!.title} · ${slot.group!.remaining} ta joy qoldi` : 'Individual dars · 60 daqiqa'}
            </div>
          </div>
          <Field label="Ismingiz">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} required autoFocus />
          </Field>
          <Field label="Telefon raqamingiz">
            <input
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              placeholder="+998 90 123 45 67"
              required
            />
          </Field>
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
            {busy ? 'Saqlanmoqda…' : 'Tasdiqlash'}
          </Button>
          <p className="text-center text-xs text-stone-500">Ma’lumotlaringiz faqat o‘qituvchiga ko‘rinadi.</p>
        </form>
      )}
    </Modal>
  );
}
