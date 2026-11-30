import { useMemo, useRef, useState } from 'react';
import { HelpButton, HowToGuide, LEARN_STEP } from '../components/HowToGuide';
import { RotatingBackground } from '../components/RotatingBackground';
import { BrandHome, Button, Modal, SiteFooter } from '../components/ui';
import { STUDENT_BACKGROUNDS } from '../lib/backgrounds';
import { CONSONANTS, TOPICS, VOWELS, WORDS, canSpeak, progress, shuffle, speakKorean, type Letter, type Word } from '../lib/korean';

type Tab = 'alphabet' | 'cards' | 'quiz';

const TABS: [Tab, string, string][] = [
  ['alphabet', '🔤', 'Alifbo'],
  ['cards', '🃏', 'Kartochkalar'],
  ['quiz', '🎮', 'O‘yin'],
];

export default function LearnPage() {
  const [tab, setTab] = useState<Tab>('alphabet');
  const [guide, setGuide] = useState(false);
  return (
    <>
      <RotatingBackground images={STUDENT_BACKGROUNDS} />
      <HowToGuide open={guide} onClose={() => setGuide(false)} startAt={LEARN_STEP} />
      <div className="relative z-10 mx-auto min-h-dvh max-w-4xl px-4 pb-16">
        <header className="flex items-center justify-between gap-2 py-5">
          <BrandHome subtitle="Koreys tilini o‘rganamiz" />
          <div className="flex shrink-0 items-center gap-2">
            <a
              href="/"
              aria-label="Orqaga"
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 text-sm font-medium text-white backdrop-blur hover:bg-white/20"
            >
              <span aria-hidden="true">←</span>
              <span className="max-[419px]:hidden">Orqaga</span>
            </a>
            <HelpButton onClick={() => setGuide(true)} />
          </div>
        </header>

        <section className="mb-4 rounded-3xl bg-black/30 p-6 text-white ring-1 ring-white/15 backdrop-blur-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200/90">한국어 · Koreys tili</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">O‘ynab o‘rganing</h1>
          <p className="mt-2 max-w-xl text-sm text-white/80">
            Harflarni bosing va tinglang, so‘zlarni kartochkada yodlang, keyin o‘yinda o‘zingizni sinang. Natijalaringiz shu qurilmada saqlanadi.
          </p>
        </section>

        <nav className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-black/35 p-1.5 ring-1 ring-white/10 backdrop-blur-md">
          {TABS.map(([id, icon, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition ${
                tab === id ? 'bg-white text-stone-900 shadow' : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span aria-hidden="true">{icon}</span>
              {label}
            </button>
          ))}
        </nav>

        <main className="rounded-3xl bg-stone-50/95 p-4 shadow-2xl shadow-black/30 ring-1 ring-white/20 backdrop-blur-md sm:p-6">
          {tab === 'alphabet' && <AlphabetTab />}
          {tab === 'cards' && <CardsTab />}
          {tab === 'quiz' && <QuizTab />}
        </main>
        {!canSpeak() && <p className="mt-3 text-center text-xs text-white/60">Bu brauzer ovozli talaffuzni qo‘llamaydi.</p>}
        <SiteFooter />
      </div>
    </>
  );
}

function SpeakButton({ text, label = 'Tinglash', className = '' }: { text: string; label?: string; className?: string }) {
  if (!canSpeak()) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        speakKorean(text);
      }}
      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand-700 px-4 text-sm font-medium text-white shadow hover:bg-brand-800 ${className}`}
      aria-label={`${label}: ${text}`}
    >
      🔊 {label}
    </button>
  );
}

// ---------------------------------------------------------------- Alifbo
/** Plitkadagi qisqa yozuv — rasmiy lotin transkripsiyasi (darsliklardagi kabi). */
const TILE_LABEL: Record<string, string> = {
  ㄱ: 'g/k', ㄴ: 'n', ㄷ: 'd/t', ㄹ: 'r/l', ㅁ: 'm', ㅂ: 'b/p', ㅅ: 's', ㅇ: '–/ng', ㅈ: 'j', ㅊ: 'ch', ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h',
  ㅏ: 'a', ㅑ: 'ya', ㅓ: 'eo', ㅕ: 'yeo', ㅗ: 'o', ㅛ: 'yo', ㅜ: 'u', ㅠ: 'yu', ㅡ: 'eu', ㅣ: 'i',
};

function AlphabetTab() {
  const [open, setOpen] = useState<Letter | null>(null);
  const group = (title: string, note: string, letters: Letter[]) => (
    <section>
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-3 text-sm text-stone-500">{note}</p>
      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-7">
        {letters.map((l) => (
          <li key={l.char}>
            <button
              onClick={() => {
                setOpen(l);
                speakKorean(l.say);
              }}
              className="flex aspect-square w-full flex-col items-center justify-center rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-md active:scale-95"
            >
              <span lang="ko" className="text-3xl font-semibold text-stone-900">
                {l.char}
              </span>
              <span className="mt-1 max-w-full truncate px-1 text-xs text-stone-500">{TILE_LABEL[l.char] ?? l.hint}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
  return (
    <div className="space-y-6">
      <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
        💡 Koreys alifbosi — <b>Hangul</b>. Unda 14 ta asosiy undosh va 10 ta asosiy unli bor. Harflar bo‘g‘in bo‘lib birlashadi: <span lang="ko">ㄱ + ㅏ = 가</span> (ga).
      </p>
      {group('Undoshlar', 'Harfni bosing — tovushini eshiting va misol so‘zni ko‘ring.', CONSONANTS)}
      {group('Unlilar', 'Unlilar har doim bo‘g‘in ichida yoziladi: ㅇ + ㅏ = 아.', VOWELS)}
      <Modal open={!!open} onClose={() => setOpen(null)} title="Harf">
        {open && (
          <div className="space-y-4 text-center">
            <div lang="ko" className="text-7xl font-semibold">
              {open.char}
            </div>
            <div className="text-stone-600">
              O‘qilishi: <b>{open.hint}</b>
            </div>
            <SpeakButton text={open.say} label={`“${open.say}” ni tinglash`} />
            <div className="rounded-2xl bg-stone-50 p-4">
              <div className="text-xs uppercase tracking-wider text-stone-400">Misol</div>
              <div lang="ko" className="mt-1 text-3xl font-semibold">
                {open.example.ko}
              </div>
              <div className="text-sm text-stone-500">{open.example.rr}</div>
              <div className="mt-1 font-medium">{open.example.uz}</div>
              <SpeakButton text={open.example.ko} className="mt-3" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------- Kartochkalar
function CardsTab() {
  const [topicName, setTopicName] = useState<string>(TOPICS[0].name);
  const topic = TOPICS.find((x) => x.name === topicName) ?? TOPICS[0];
  const [mode, setMode] = useState<'cards' | 'list'>('cards');
  const [known, setKnown] = useState<string[]>(progress.known);
  // Tartibli mavzular (sonlar, hafta kunlari) ketma-ket, qolganlari aralash
  const deck = useMemo(() => {
    const words = WORDS.filter((w) => w.topic === topic.name);
    return topic.ordered ? words : shuffle(words);
  }, [topic]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const word = deck[i % deck.length];

  function answer(isKnown: boolean) {
    const next = isKnown ? [...new Set([...known, word.ko])] : known.filter((k) => k !== word.ko);
    setKnown(next);
    progress.setKnown(next);
    setFlipped(false);
    setI(i + 1);
  }

  function chooseTopic(name: string) {
    setTopicName(name);
    setI(0);
    setFlipped(false);
  }

  const pct = Math.round((known.length / WORDS.length) * 100);

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1 flex justify-between text-sm">
          <span className="font-medium">Yodlangan so‘zlar</span>
          <span className="text-stone-500">
            {known.length} / {WORDS.length}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-stone-200">
          <div className="h-full rounded-full bg-linear-to-r from-brand-600 to-emerald-400 transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TOPICS.map((tp) => {
          const total = WORDS.filter((w) => w.topic === tp.name).length;
          const done = WORDS.filter((w) => w.topic === tp.name && known.includes(w.ko)).length;
          const active = topic.name === tp.name;
          return (
            <button
              key={tp.name}
              onClick={() => chooseTopic(tp.name)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                active ? 'border-brand-700 bg-brand-700 text-white' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
              }`}
            >
              <span aria-hidden="true">{tp.emoji}</span>
              {tp.name}
              <span className={`text-xs ${active ? 'text-white/70' : 'text-stone-400'}`}>{done === total ? '✓' : `${done}/${total}`}</span>
            </button>
          );
        })}
      </div>

      {topic.note && <p className="rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-900">ℹ️ {topic.note}</p>}

      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-stone-200/70 p-1 text-sm font-medium">
          {(
            [
              ['cards', '🃏 Kartochka'],
              ['list', '📋 Ro‘yxat'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`rounded-lg px-3 py-1.5 transition ${mode === id ? 'bg-white text-stone-900 shadow' : 'text-stone-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {mode === 'cards' && (
          <span className="text-sm text-stone-500">
            {(i % deck.length) + 1} / {deck.length}
          </span>
        )}
      </div>

      {mode === 'list' ? (
        <ol className="divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white">
          {deck.map((w, idx) => (
            <li key={w.ko} className="flex items-center gap-3 px-4 py-3">
              <span className="w-6 shrink-0 text-right text-xs text-stone-400">{idx + 1}</span>
              <span className="min-w-0 flex-1">
                <span lang="ko" className="block break-keep text-xl font-semibold leading-snug">
                  {w.ko}
                  {known.includes(w.ko) && (
                    <span className="ml-2 align-middle text-sm text-emerald-600" aria-label="yodlangan">
                      ✓
                    </span>
                  )}
                </span>
                <span className="block break-words text-xs text-stone-500">{w.rr}</span>
                <span className="mt-0.5 block text-sm font-medium text-brand-800">{w.uz}</span>
              </span>
              {canSpeak() && (
                <button
                  onClick={() => speakKorean(w.ko)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 hover:bg-brand-50"
                  aria-label={`Tinglash: ${w.ko}`}
                >
                  🔊
                </button>
              )}
            </li>
          ))}
        </ol>
      ) : (
      <>
      <button
        onClick={() => setFlipped(!flipped)}
        className="relative flex min-h-64 w-full flex-col items-center justify-center rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-lg transition active:scale-[0.99]"
        aria-label={flipped ? 'Kartochkani yopish' : 'Tarjimani ko‘rish'}
      >
        {known.includes(word.ko) && <span className="absolute right-4 top-4 rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-700">✓ bilaman</span>}
        <span lang="ko" className="break-keep text-5xl font-semibold text-stone-900">
          {word.ko}
        </span>
        {flipped ? (
          <span className="mt-4">
            <span className="block text-stone-500">{word.rr}</span>
            <span className="mt-1 block text-2xl font-semibold text-brand-800">{word.uz}</span>
          </span>
        ) : (
          <span className="mt-4 text-sm text-stone-400">Tarjimani ko‘rish uchun bosing 👆</span>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <SpeakButton text={word.ko} />
        <Button variant="secondary" onClick={() => answer(false)}>
          🔁 Yana takrorlayman
        </Button>
        <Button onClick={() => answer(true)}>✓ Bilaman</Button>
      </div>
      </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- O'yin (viktorina)
interface Question {
  word: Word;
  toUz: boolean; // true: koreyscha -> o'zbekcha
  options: Word[];
}

const QUESTIONS = 10;

/** Ma'no kaliti: "1 — bir" va "1 — bir (xitoycha)" bir xil ma'no — bitta savolda birga chiqmasin. */
const meaning = (w: Word) => /^\d+/.exec(w.uz)?.[0] ?? w.uz;

function makeQuiz(): Question[] {
  return shuffle(WORDS)
    .slice(0, QUESTIONS)
    .map((word) => {
      const sameTopic = WORDS.filter((w) => w.topic === word.topic && w.ko !== word.ko);
      const others = WORDS.filter((w) => w.topic !== word.topic);
      const seen = new Set([meaning(word)]);
      const wrong: Word[] = [];
      for (const w of [...shuffle(sameTopic).slice(0, 2), ...shuffle(others)]) {
        if (wrong.length === 3) break;
        if (seen.has(meaning(w))) continue;
        seen.add(meaning(w));
        wrong.push(w);
      }
      return { word, toUz: Math.random() < 0.6, options: shuffle([word, ...wrong]) };
    });
}

function QuizTab() {
  const [quiz, setQuiz] = useState<Question[] | null>(null);
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<Word | null>(null);
  const [best, setBest] = useState(progress.best);
  const [newRecord, setNewRecord] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  function start() {
    setQuiz(makeQuiz());
    setN(0);
    setScore(0);
    setPicked(null);
    setNewRecord(false);
  }

  if (!quiz) {
    return (
      <div className="space-y-5 py-6 text-center">
        <div className="text-6xl" aria-hidden="true">
          🎮
        </div>
        <div>
          <h2 className="text-xl font-semibold">So‘z viktorinasi</h2>
          <p className="mt-1 text-stone-500">{QUESTIONS} ta savol. To‘g‘ri tarjimani tanlang!</p>
        </div>
        {best > 0 && (
          <p className="text-sm">
            🏆 Eng yaxshi natijangiz: <b>{best} / {QUESTIONS}</b>
          </p>
        )}
        <Button onClick={start} className="px-8 text-base">
          Boshlash
        </Button>
      </div>
    );
  }

  if (n >= quiz.length) {
    const stars = score >= 9 ? 3 : score >= 6 ? 2 : score >= 3 ? 1 : 0;
    const message = ['Harakat qilishda davom eting! 💪', 'Yaxshi boshlanish! 👍', 'Zo‘r natija! 🎉', 'Ajoyib! Siz chempionsiz! 🏆'][stars];
    return (
      <div className="space-y-4 py-6 text-center">
        <div className="text-5xl tracking-widest" aria-label={`${stars} yulduz`}>
          {'★'.repeat(stars)}
          <span className="text-stone-300">{'★'.repeat(3 - stars)}</span>
        </div>
        <div className="text-4xl font-bold">
          {score} / {quiz.length}
        </div>
        <p className="text-lg">{message}</p>
        {newRecord && <p className="text-sm font-medium text-emerald-700">🎉 Yangi rekord!</p>}
        <Button onClick={start} className="px-8 text-base">
          Qayta o‘ynash
        </Button>
      </div>
    );
  }

  const q = quiz[n];
  const prompt = q.toUz ? q.word.ko : q.word.uz;

  function pick(w: Word) {
    if (picked) return;
    setPicked(w);
    const correct = w.ko === q.word.ko;
    if (correct) setScore((s) => s + 1);
    speakKorean(q.word.ko);
  }

  function next() {
    const isLast = n + 1 >= quiz!.length;
    if (isLast && score > best) {
      setBest(score);
      setNewRecord(true);
      progress.setBest(score);
    }
    setPicked(null);
    setN(n + 1);
    // Telefonda javob tugmasi pastda — keyingi savol tepadan boshlanib ko'rinsin
    requestAnimationFrame(() => {
      const el = rootRef.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  return (
    <div ref={rootRef} className="scroll-mt-4 space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">
          Savol {n + 1} / {quiz.length}
        </span>
        <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-800">⭐ {score}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full bg-brand-600 transition-all" style={{ width: `${(n / quiz.length) * 100}%` }} />
      </div>

      <div className="rounded-3xl bg-white p-6 text-center shadow-lg">
        <div className="text-xs font-medium uppercase tracking-wider text-brand-700">{TOPICS.find((tp) => tp.name === q.word.topic)?.emoji} {q.word.topic}</div>
        <div className="mt-1 text-sm text-stone-500">{q.toUz ? 'Bu so‘z o‘zbekchada nima?' : 'Koreyschasini toping:'}</div>
        <div lang={q.toUz ? 'ko' : 'uz'} className="mt-2 break-keep text-4xl font-semibold">
          {prompt}
        </div>
        {q.toUz && <SpeakButton text={q.word.ko} className="mt-3" />}
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {q.options.map((o) => {
          const isRight = o.ko === q.word.ko;
          const state = !picked ? 'idle' : isRight ? 'right' : o === picked ? 'wrong' : 'dim';
          const cls = {
            idle: 'border-stone-200 bg-white hover:border-brand-600 hover:bg-brand-50',
            right: 'border-emerald-500 bg-emerald-50 text-emerald-900',
            wrong: 'border-red-400 bg-red-50 text-red-800',
            dim: 'border-stone-200 bg-white opacity-50',
          }[state];
          return (
            <li key={o.ko}>
              <button onClick={() => pick(o)} disabled={!!picked} className={`flex min-h-14 w-full items-center justify-between gap-2 rounded-2xl border-2 px-4 text-left text-lg font-medium transition ${cls}`}>
                <span lang={q.toUz ? 'uz' : 'ko'}>{q.toUz ? o.uz : o.ko}</span>
                {state === 'right' && <span aria-label="to‘g‘ri">✓</span>}
                {state === 'wrong' && <span aria-label="noto‘g‘ri">✗</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {picked && (
        <div className={`rounded-2xl p-4 ${picked.ko === q.word.ko ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
          <p className="font-semibold">{picked.ko === q.word.ko ? 'To‘g‘ri! 🎉' : 'Deyarli! To‘g‘ri javob:'}</p>
          <p>
            <span lang="ko" className="font-semibold">
              {q.word.ko}
            </span>{' '}
            ({q.word.rr}) — {q.word.uz}
          </p>
          <Button onClick={next} className="mt-3 w-full sm:w-auto">
            {n + 1 >= quiz.length ? 'Natijani ko‘rish' : 'Keyingi savol →'}
          </Button>
        </div>
      )}
    </div>
  );
}
