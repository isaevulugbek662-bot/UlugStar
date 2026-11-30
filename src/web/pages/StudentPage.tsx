import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { HelpButton, HowToGuide, guideSeen } from '../components/HowToGuide';
import { WelcomeQuote } from '../components/Quote';
import { RotatingBackground } from '../components/RotatingBackground';
import { Alert, BrandHome, Button, Field, Legend, Modal, SiteFooter, WeekNav, dayLabel, inputClass, slotClasses, slotLabel } from '../components/ui';
import { STUDENT_BACKGROUNDS } from '../lib/backgrounds';
import { canSpeak, speakKorean, wordOfDay } from '../lib/korean';
import { ApiError, publicApi, type Booking, type Day, type Slot } from '../lib/api';
import { randomQuote } from '../lib/quotes';
import { addDays, formatTime, mondayOf, seoulParts, todayTashkent } from '../lib/time';
import { DualTime, Flag, LiveClocks, formatTimeSeoul } from '../components/TimeZones';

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
            Bo‘sh vaqtni tanlang va <b>individual</b> yoki <b>guruh</b> darsini belgilang. Har bir dars 60 daqiqa. Vaqtlar O‘zbekiston va Janubiy Koreya
            soatida ko‘rsatiladi.
          </p>
          <LiveClocks className="mt-4" />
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
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/70">
          <span className="inline-flex items-center gap-1.5">
            <Flag country="uz" /> <b className="text-white">10:00</b> — Toshkent vaqti
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Flag country="kr" /> <b className="text-white">14:00</b> — Seul vaqti (+4 soat)
          </span>
        </p>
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
                  aria-label={`Toshkent ${formatTime(s.startsAt)}, Seul ${formatTimeSeoul(s.startsAt)} — ${slotLabel(s)}`}
                  className={`flex w-full flex-col items-start rounded-xl border px-3 py-2 text-left transition disabled:cursor-not-allowed ${slotClasses(s)}`}
                >
                  <span className="flex items-center gap-1.5 text-base font-semibold tabular-nums">
                    <Flag country="uz" className="h-2.5 w-[15px]" />
                    {formatTime(s.startsAt)}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs tabular-nums opacity-80">
                    <Flag country="kr" className="h-2.5 w-[15px]" />
                    {formatTimeSeoul(s.startsAt, false)}
                    {seoulParts(s.startsAt).date !== day.date && <span className="text-[10px]">+1 kun</span>}
                  </span>
                  <span className="mt-0.5 text-xs">{slotLabel(s)}</span>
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
