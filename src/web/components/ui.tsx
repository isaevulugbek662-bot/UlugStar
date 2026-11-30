import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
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
        <span className="block whitespace-nowrap text-lg font-bold leading-tight text-white">
          Verdicee
          <sup className="ml-0.5 align-super text-[0.6em] font-semibold text-amber-200/90" aria-label="ro‘yxatdan o‘tgan belgi">
            ®
          </sup>
        </span>
        <SinceBadge />
        <span className="mt-0.5 block truncate text-xs text-white/60">{subtitle}</span>
      </span>
    </a>
  );
}

/** "— SINCE 2023 —" ko'rinishidagi nafis belgi. */
export function SinceBadge({ onLight = false, className = '' }: { onLight?: boolean; className?: string }) {
  const text = onLight ? 'text-amber-700' : 'text-amber-200/90';
  const line = onLight ? 'bg-amber-600/50' : 'bg-amber-200/60';
  return (
    <span className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase leading-none tracking-[0.28em] ${text} ${className}`}>
      <span aria-hidden="true" className={`h-px w-3 ${line}`} />
      Since 2023
      <span aria-hidden="true" className={`h-px w-3 ${line}`} />
    </span>
  );
}

const TELEGRAM_URL = 'https://t.me/UlugStar7';

/** Barcha sahifalar pastidagi imzo: "Powered by UlugStar" — Telegram'ga olib boradi. */
export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-12 flex flex-col items-center gap-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
      <p className="text-xs text-white/50">© 2023–{new Date().getFullYear()} Verdicee® · Vaqtlar: Toshkent (UTC+5) va Seul (UTC+9)</p>
      <a
        href={TELEGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Powered by UlugStar — Telegram’da yozish"
        className="group inline-flex items-center gap-2 rounded-full bg-black/30 px-4 py-2 text-xs text-white/70 ring-1 ring-white/15 backdrop-blur-md transition hover:bg-black/45 hover:text-white active:scale-95"
      >
        <span>Powered by</span>
        <span className="font-semibold tracking-wide text-amber-200 group-hover:text-amber-100">UlugStar</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-[#2AABEE]">
          <path d="M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm5.56 8.16-1.82 8.6c-.14.6-.5.76-1 .47l-2.78-2.05-1.34 1.29c-.15.15-.27.27-.56.27l.2-2.83 5.15-4.65c.22-.2-.05-.31-.35-.11l-6.37 4-2.74-.86c-.6-.19-.61-.6.12-.88l10.7-4.13c.5-.18.93.12.79.88Z" />
        </svg>
      </a>
    </footer>
  );
}

/** Ochiq oynalar soni — bir nechta oyna ustma-ust ochilsa, sahifa aylantirish faqat oxirgisi yopilganda qaytadi. */
let openDialogs = 0;

/** Oyna ochiq paytda orqadagi sahifa siljimaydi. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    openDialogs++;
    document.body.style.overflow = 'hidden';
    return () => {
      openDialogs = Math.max(0, openDialogs - 1);
      if (openDialogs === 0) document.body.style.overflow = '';
    };
  }, [active]);
}

/**
 * Hamma oynalar uchun yagona qobiq: `document.body` ga portal orqali chiziladi.
 * Muhim: ota elementda `backdrop-filter` (blur) yoki `transform` bo'lsa, `position: fixed` ekranga emas,
 * o'sha elementga bog'lanib qoladi — oyna noto'g'ri joyda ochiladi. Portal buni butunlay bartaraf etadi.
 */
export function DialogShell({ onClose, label, children, className = '' }: { onClose: () => void; label: string; children: ReactNode; className?: string }) {
  useScrollLock(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={label}
    >
      <div className="animate-overlay-in absolute inset-0 bg-stone-950/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`animate-dialog-in relative flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/40 ${className}`}>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null;
  return (
    <DialogShell onClose={onClose} label={title}>
      <div className="flex items-center justify-between gap-4 border-b border-stone-100 px-5 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button
          onClick={onClose}
          className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
          aria-label="Yopish"
        >
          ✕
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain p-5">{children}</div>
    </DialogShell>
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
