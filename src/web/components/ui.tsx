import { useEffect, type ReactNode } from 'react';
import type { Slot } from '../lib/api';
import { formatDayMonth, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/time';

/**
 * Butun sahifa orqasidagi rasm. `fixed` qatlam (background-attachment emas) — iOS Safari'da ham to'g'ri ishlaydi.
 * Rasm ustidagi gradient matn o'qilishini ta'minlaydi; rasm yuklanguncha `fallback` rang ko'rinadi.
 */
export function PageBackground({ src, fallback, overlay, focus = 'center' }: { src: string; fallback: string; overlay: string; focus?: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" style={{ backgroundColor: fallback }}>
      <img src={src} alt="" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: focus }} />
      <div className={`absolute inset-0 ${overlay}`} />
    </div>
  );
}

/**
 * Sarlavhadagi "Z" logotipi va nomi — bosilganda bosh sahifaga qaytaradi.
 * Allaqachon bosh sahifada bo'lsa: tepaga silliq ko'tariladi va `onHome` (masalan, joriy haftaga qaytish) chaqiriladi.
 */
export function BrandHome({ subtitle, href = '/', onHome }: { subtitle: string; href?: string; onHome?: () => void }) {
  return (
    <a
      href={href}
      aria-label="Bosh sahifaga qaytish"
      title="Bosh sahifa"
      onClick={(e) => {
        if (window.location.pathname === href) {
          e.preventDefault();
          onHome?.();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }}
      className="group -m-1.5 flex min-w-0 items-center gap-3 rounded-2xl p-1.5 transition hover:bg-white/10 active:scale-[0.97]"
    >
      <img src="/favicon.svg" alt="" className="h-10 w-10 shrink-0 rounded-xl shadow-lg shadow-black/30 transition group-hover:scale-105" />
      <span className="min-w-0">
        <span className="block text-lg font-bold leading-tight text-white">Ziya Academy</span>
        <span className="block truncate text-sm text-white/70">{subtitle}</span>
      </span>
    </a>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-stone-900/50" onClick={onClose} />
      <div className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="-m-2 rounded-lg p-2 text-stone-500 hover:bg-stone-100" aria-label="Yopish">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'glass' }) {
  const styles = {
    glass: 'border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/20 disabled:border-white/10 disabled:text-white/30',
    primary: 'bg-brand-700 text-white hover:bg-brand-800 disabled:bg-stone-300',
    secondary: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 disabled:text-stone-400',
    danger: 'border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:text-stone-400',
    ghost: 'text-stone-700 hover:bg-stone-100 disabled:text-stone-300',
  }[variant];
  return (
    <button
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition disabled:cursor-not-allowed ${styles} ${className}`}
    />
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-red-600">{error}</span>}
    </label>
  );
}

export const inputClass =
  'block w-full min-h-11 rounded-xl border border-stone-300 bg-white px-3.5 text-base outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'info'; children: ReactNode }) {
  const s = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    info: 'border-sky-200 bg-sky-50 text-sky-800',
  }[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${s}`}>
      {children}
    </div>
  );
}

export function WeekNav({
  weekStart,
  onPrev,
  onNext,
  canPrev,
  canNext,
  onDark = false,
}: {
  weekStart: string;
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
  onDark?: boolean;
}) {
  const end = new Date(Date.parse(weekStart) + 6 * 86400_000).toISOString().slice(0, 10);
  const variant = onDark ? 'glass' : 'secondary';
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant={variant} onClick={onPrev} disabled={!canPrev} aria-label="Oldingi hafta" className="w-11 px-0">
        ‹
      </Button>
      <div className="text-center">
        <div className={`text-sm ${onDark ? 'text-white/60' : 'text-stone-500'}`}>Hafta</div>
        <div className={`font-semibold ${onDark ? 'text-white' : ''}`}>
          {formatDayMonth(weekStart)} – {formatDayMonth(end)}
        </div>
      </div>
      <Button variant={variant} onClick={onNext} disabled={!canNext} aria-label="Keyingi hafta" className="w-11 px-0">
        ›
      </Button>
    </div>
  );
}

export function Legend({ onDark = false }: { onDark?: boolean }) {
  const items = [
    ['bg-white border-brand-600', 'Bo‘sh — individual dars'],
    ['bg-indigo-50 border-indigo-400', 'Guruh darsi — joy bor'],
    ['bg-stone-200 border-stone-300', 'Band / to‘lgan'],
  ];
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-2 text-xs ${onDark ? 'text-white/80' : 'text-stone-600'}`}>
      {items.map(([cls, label]) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className={`inline-block h-3.5 w-3.5 rounded border ${cls}`} /> {label}
        </li>
      ))}
    </ul>
  );
}

export function dayLabel(date: string, weekday: number, short = false) {
  return `${short ? WEEKDAYS_SHORT[weekday] : WEEKDAYS[weekday]}, ${formatDayMonth(date)}`;
}

export function slotClasses(slot: Slot): string {
  switch (slot.status) {
    case 'free':
      return 'border-brand-600 bg-white text-brand-800 hover:bg-brand-50 active:bg-brand-100';
    case 'group':
      return 'border-indigo-400 bg-indigo-50 text-indigo-900 hover:bg-indigo-100';
    case 'full':
    case 'busy':
      return 'border-stone-300 bg-stone-200 text-stone-500 line-through decoration-stone-400/60';
    case 'past':
      return 'border-stone-200 bg-stone-100 text-stone-400';
  }
}

export function slotLabel(slot: Slot): string {
  switch (slot.status) {
    case 'free':
      return 'Bo‘sh';
    case 'group':
      return `Guruh · ${slot.group!.remaining} joy`;
    case 'full':
      return 'Guruh to‘lgan';
    case 'busy':
      return 'Band';
    case 'past':
      return 'O‘tgan';
  }
}
