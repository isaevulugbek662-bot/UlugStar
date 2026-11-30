import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { DialogShell } from './ui';

const SEEN_KEY = 'ziya:guide-seen';

export function guideSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* private rejim */
  }
}

interface Step {
  emoji: string;
  title: string;
  body: ReactNode;
}

const Demo = ({ children }: { children: ReactNode }) => <div className="mt-4 rounded-2xl bg-stone-100 p-4">{children}</div>;

const SlotDemo = ({ cls, time, label }: { cls: string; time: string; label: string }) => (
  <div className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left ${cls}`}>
    <span className="font-semibold tabular-nums">{time}</span>
    <span className="text-xs">{label}</span>
  </div>
);

const STEPS: Step[] = [
  {
    emoji: '👋',
    title: 'Xush kelibsiz!',
    body: (
      <>
        <p>Bu yerda koreys tili darsiga <b>1 daqiqada</b> yozilasiz va o‘yin orqali so‘z o‘rganasiz.</p>
        <p className="mt-2">Keling, qanday foydalanishni 5 qadamda ko‘rsatamiz.</p>
      </>
    ),
  },
  {
    emoji: '📅',
    title: 'Kun va vaqtni tanlang',
    body: (
      <>
        <p>
          <b>Kalendardan</b> kunni bosing — pastda shu kunning vaqtlari chiqadi. <b>‹ ›</b> tugmalari bilan oyni almashtiring.
        </p>
        <Demo>
          <div className="grid grid-cols-4 gap-1.5 text-center text-sm font-semibold">
            <span className="rounded-lg bg-emerald-50 py-1.5 text-emerald-900 ring-1 ring-emerald-200">12</span>
            <span className="rounded-lg bg-indigo-50 py-1.5 text-indigo-900 ring-1 ring-indigo-200">13</span>
            <span className="rounded-lg bg-rose-50 py-1.5 text-rose-400 line-through ring-1 ring-rose-100">14</span>
            <span className="rounded-lg bg-stone-200/70 py-1.5 text-stone-400">15</span>
          </div>
          <ul className="mb-4 mt-2 space-y-1 text-xs text-stone-600">
            <li>🟢 <b>Yashil kun</b> — bo‘sh vaqt bor</li>
            <li>🟣 <b>Binafsha</b> — faqat guruhda joy bor</li>
            <li>🔴 <b>Qizil</b> — hamma vaqt band</li>
            <li>⚪ <b>Kulrang</b> — dam olish kuni</li>
          </ul>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <SlotDemo cls="border-brand-600 bg-white text-brand-800" time="10:00" label="Bo‘sh" />
            <SlotDemo cls="border-indigo-400 bg-indigo-50 text-indigo-900" time="14:00" label="Guruh · 3 joy" />
            <SlotDemo cls="border-stone-300 bg-stone-200 text-stone-500 line-through" time="16:00" label="Band" />
          </div>
          <ul className="mt-3 space-y-1 text-xs text-stone-600">
            <li>🟢 <b>Bo‘sh</b> — individual dars (faqat siz va o‘qituvchi)</li>
            <li>🟣 <b>Guruh</b> — boshqa o‘quvchilar bilan birga, nechta joy qolgani yozilgan</li>
            <li>⚪ <b>Band / to‘lgan</b> — bu vaqtni tanlab bo‘lmaydi</li>
          </ul>
        </Demo>
      </>
    ),
  },
  {
    emoji: '✍️',
    title: 'Darsga yoziling',
    body: (
      <>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Bo‘sh yoki guruh vaqtini bosing.</li>
          <li>
            Dars turini belgilang: <b>👤 Individual</b> (faqat siz) yoki <b>👥 Guruh</b> (boshqalar ham qo‘shiladi).
          </li>
          <li>
            <b>Ismingiz</b> va <b>telefon raqamingizni</b> yozing — 🇺🇿 +998 yoki 🇰🇷 +82 ni tanlang.
          </li>
          <li>
            <b>«Yozilish»</b> tugmasini bosing.
          </li>
        </ol>
        <Demo>
          <p className="text-sm">
            ✅ Bron <b>darhol tasdiqlanadi</b>, o‘qituvchi siz bilan bog‘lanadi. Dars <b>60 daqiqa</b>.
          </p>
          <p className="mt-2 text-sm">
            🕘 Har bir vaqt ikki xil ko‘rsatiladi: <b>Toshkent</b> va <b>Seul</b> (Koreya 4 soat oldinda). Koreyada bo‘lsangiz — Seul vaqtiga qarang.
          </p>
          <p className="mt-2 text-xs text-stone-500">🔒 Ismingiz va raqamingizni faqat o‘qituvchi ko‘radi.</p>
        </Demo>
      </>
    ),
  },
  {
    emoji: '🎮',
    title: 'O‘ynab o‘rganing',
    body: (
      <>
        <p>
          Tepadagi sariq <b>«🎮 O‘rganish»</b> tugmasini bosing:
        </p>
        <ul className="mt-3 space-y-2">
          <li>
            🔤 <b>Alifbo</b> — harfni bosing, tovushini eshiting.
          </li>
          <li>
            🃏 <b>Kartochkalar</b> — 100+ so‘z, 13 mavzu. So‘zni bosing — tarjimasi chiqadi. Yodlagan bo‘lsangiz <b>«✓ Bilaman»</b>.
          </li>
          <li>
            📋 <b>Ro‘yxat</b> — mavzudagi hamma so‘zlarni birdan o‘qing va tinglang.
          </li>
          <li>
            🎯 <b>O‘yin</b> — 10 savolga javob bering, yulduz va rekord yig‘ing!
          </li>
        </ul>
        <p className="mt-3 text-sm text-stone-500">💡 Har kuni bosh sahifada «Bugungi so‘z» chiqadi.</p>
      </>
    ),
  },
  {
    emoji: '📱',
    title: 'Telefoningizga o‘rnating',
    body: (
      <>
        <p>Saytni ilova kabi bosh ekranga qo‘ying — har safar havola qidirmaysiz:</p>
        <Demo>
          <p className="text-sm">
            <b>Android:</b> o‘ng tepadagi <b>⋮</b> → <b>«Bosh ekranga qo‘shish»</b>
          </p>
          <p className="mt-2 text-sm">
            <b>iPhone:</b> pastdagi <b>□↑</b> (ulashish) → <b>«На экран Домой»</b>
          </p>
        </Demo>
      </>
    ),
  },
  {
    emoji: '🏠',
    title: 'Adashib qolsangiz',
    body: (
      <>
        <ul className="space-y-2">
          <li>
            <b>[V] Verdicee</b> belgisini bosing — bosh sahifaga qaytasiz.
          </li>
          <li>
            <b>«?»</b> tugmasi — shu yo‘riqnomani istalgan vaqt qayta ochadi.
          </li>
          <li>
            Savol bo‘lsa — pastdagi <b>«Powered by UlugStar»</b> orqali Telegram’da yozing.
          </li>
        </ul>
        <p className="mt-4 text-center text-lg font-semibold">Omad! 화이팅! 💪</p>
      </>
    ),
  },
];

/** Bosqichma-bosqich foydalanish yo'riqnomasi (birinchi kirishda avtomatik, keyin «?» tugmasi bilan). */
export function HowToGuide({ open, onClose, startAt = 0 }: { open: boolean; onClose: () => void; startAt?: number }) {
  const [i, setI] = useState(startAt);
  useEffect(() => {
    if (open) setI(startAt);
  }, [open, startAt]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setI((x) => Math.min(x + 1, STEPS.length - 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(x - 1, 0));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = useCallback(() => {
    markSeen();
    onClose();
  }, [onClose]);

  if (!open) return null;
  const step = STEPS[Math.min(i, STEPS.length - 1)];
  const last = i >= STEPS.length - 1;

  return (
    <DialogShell onClose={close} label="Qanday foydalanish">
        <div className="flex items-center justify-between px-5 pt-5">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
            Qanday foydalanish · {i + 1}/{STEPS.length}
          </span>
          <button onClick={close} className="-m-2 rounded-lg p-2 text-sm text-stone-500 hover:bg-stone-100">
            O‘tkazib yuborish
          </button>
        </div>

        <div key={i} className="animate-step-in overflow-y-auto px-5 pb-2 pt-4">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-3xl" aria-hidden="true">
            {step.emoji}
          </div>
          <h2 className="text-xl font-semibold">{step.title}</h2>
          <div className="mt-2 text-[15px] leading-relaxed text-stone-700">{step.body}</div>
        </div>

        <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
          <div className="mb-4 flex justify-center gap-1.5" aria-hidden="true">
            {STEPS.map((_, k) => (
              <button
                key={k}
                tabIndex={-1}
                onClick={() => setI(k)}
                className={`h-2 rounded-full transition-all ${k === i ? 'w-6 bg-brand-700' : 'w-2 bg-stone-300'}`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {i > 0 && (
              <button
                onClick={() => setI(i - 1)}
                className="min-h-12 flex-1 rounded-xl border border-stone-300 bg-white font-medium text-stone-800 hover:bg-stone-50"
              >
                ← Orqaga
              </button>
            )}
            <button
              onClick={() => (last ? close() : setI(i + 1))}
              autoFocus
              className="min-h-12 flex-[2] rounded-xl bg-brand-700 font-semibold text-white hover:bg-brand-800"
            >
              {last ? 'Boshlash 🚀' : i === 0 ? 'Ko‘rsating →' : 'Keyingisi →'}
            </button>
          </div>
        </div>
    </DialogShell>
  );
}

/** Sarlavhadagi «?» tugmasi. */
export function HelpButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Qanday foydalanish — yo‘riqnoma"
      title="Yo‘riqnoma"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-lg font-bold text-white backdrop-blur hover:bg-white/20 active:scale-95"
    >
      ?
    </button>
  );
}

export const LEARN_STEP = 3;
