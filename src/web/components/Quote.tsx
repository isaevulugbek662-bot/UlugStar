import { useEffect, useState } from 'react';
import type { Quote } from '../lib/quotes';
import { useScrollLock } from './ui';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Bosqichma-bosqich ko'rsatish: 1) o'zbekcha, 2) koreyscha, 3) manba/tugma. */
export function useStagedReveal(steps: number, delayMs = 1100): number {
  const [step, setStep] = useState(() => (reducedMotion() ? steps : 1));
  useEffect(() => {
    if (step >= steps) return;
    const t = setTimeout(() => setStep((s) => s + 1), delayMs);
    return () => clearTimeout(t);
  }, [step, steps, delayMs]);
  return step;
}

const fade = (visible: boolean) =>
  `transition-all duration-700 ease-out motion-reduce:transition-none ${visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`;

export function QuoteText({ quote, step, size = 'lg' }: { quote: Quote; step: number; size?: 'lg' | 'md' }) {
  const big = size === 'lg';
  return (
    <figure>
      <blockquote>
        <p lang="uz" className={`${fade(step >= 1)} font-serif ${big ? 'text-2xl leading-snug sm:text-3xl' : 'text-lg leading-snug'} text-white`}>
          “{quote.uz}”
        </p>
        <div className={`${fade(step >= 2)} my-4 flex items-center gap-3`} aria-hidden="true">
          <span className="h-px w-10 bg-amber-200/60" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-amber-200/80">한국어</span>
        </div>
        <p lang="ko" className={`${fade(step >= 2)} ${big ? 'text-xl sm:text-2xl' : 'text-base'} break-keep leading-relaxed text-amber-100`}>
          {quote.ko}
        </p>
      </blockquote>
      <figcaption className={`${fade(step >= 3)} mt-4 text-sm text-white/60`}>— {quote.source}</figcaption>
    </figure>
  );
}

/** O'quvchilar saytga kirishdan oldin ko'radigan salomlashuv oynasi. */
export function WelcomeQuote({ quote, onEnter }: { quote: Quote; onEnter: () => void }) {
  const step = useStagedReveal(3);
  useScrollLock(true);
  useEffect(() => {
    // Enter — fokusdagi tugma o'zi bosiladi; bu yerda faqat Escape
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onEnter();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onEnter]);

  return (
    <div
      className="fixed inset-0 z-40 flex overflow-y-auto bg-black/45 px-5 py-16 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Ilm haqida hikmat"
    >
      <div className="m-auto w-full max-w-xl rounded-3xl bg-black/45 p-7 shadow-2xl shadow-black/50 ring-1 ring-white/15 backdrop-blur-md sm:p-10">
        <div className="mb-6 flex items-center gap-3">
          <img src="/favicon.svg" alt="" className="h-9 w-9 rounded-lg" />
          <div>
            <div className="text-sm font-semibold text-white">
              Verdicee<sup className="ml-0.5 text-[0.6em] text-amber-200/90">®</sup>
            </div>
            <div className="text-xs uppercase tracking-[0.2em] text-amber-200/80">Ilm haqida hikmat · since 2023</div>
          </div>
        </div>
        <QuoteText quote={quote} step={step} />
        <div className={`${fade(step >= 3)} mt-8`}>
          <button
            onClick={onEnter}
            autoFocus
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-stone-900 shadow-lg transition hover:bg-amber-50 sm:w-auto"
          >
            Darslarga o‘tish <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
      {step < 3 && (
        <button onClick={onEnter} className="fixed right-4 top-[max(1rem,env(safe-area-inset-top))] rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/10 hover:text-white">
          O‘tkazib yuborish
        </button>
      )}
    </div>
  );
}
