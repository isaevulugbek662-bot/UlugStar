import { useEffect, useState } from 'react';
import { formatFull, formatFullSeoul, formatTime, formatTimeSeoul, seoulParts, tashkentParts } from '../lib/time';

/** Kichik bayroqcha — Windows'da emoji-bayroqlar ko'rinmagani uchun oddiy SVG. */
export function Flag({ country, className = 'h-3 w-[18px]' }: { country: 'uz' | 'kr'; className?: string }) {
  if (country === 'uz') {
    return (
      <svg viewBox="0 0 18 12" className={`inline-block shrink-0 rounded-[2px] ring-1 ring-black/10 ${className}`} aria-hidden="true">
        <rect width="18" height="4" fill="#1EB4E6" />
        <rect y="4" width="18" height="4" fill="#fff" />
        <rect y="8" width="18" height="4" fill="#1EB53A" />
        <rect y="3.7" width="18" height=".6" fill="#CE1126" />
        <rect y="7.7" width="18" height=".6" fill="#CE1126" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 18 12" className={`inline-block shrink-0 rounded-[2px] ring-1 ring-black/10 ${className}`} aria-hidden="true">
      <rect width="18" height="12" fill="#fff" />
      <circle cx="9" cy="6" r="2.6" fill="#CD2E3A" />
      <path d="M6.4 6a2.6 2.6 0 0 1 5.2 0 1.3 1.3 0 0 1-2.6 0 1.3 1.3 0 0 0-2.6 0Z" fill="#0047A0" />
      <g stroke="#000" strokeWidth=".45">
        <path d="M2.6 2.6l1.4-1.4M3.1 3.1l1.4-1.4M3.6 3.6l1.4-1.4M13 9.4l1.4-1.4M13.5 9.9l1.4-1.4M14 10.4l1.4-1.4M13 2.2l1.4 1.4M14 1.2l1.4 1.4M2.6 9.4l1.4 1.4M3.6 8.4l1.4 1.4" />
      </g>
    </svg>
  );
}

/** Hozirgi vaqt ikki shaharda — kim qayerdan kirsa ham adashmasin. */
export function LiveClocks({ className = '' }: { className?: string }) {
  const [now, setNow] = useState(() => new Date().toISOString());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date().toISOString()), 15_000);
    return () => clearInterval(t);
  }, []);
  const item = (country: 'uz' | 'kr', city: string, time: string) => (
    <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/15">
      <Flag country={country} />
      <div className="leading-tight">
        <div className="text-[11px] text-white/60">{city}</div>
        <div className="font-semibold tabular-nums text-white">{time}</div>
      </div>
    </div>
  );
  return (
    <div className={`flex flex-wrap gap-2 ${className}`} aria-label="Hozirgi vaqt">
      {item('uz', 'Toshkent hozir', tashkentParts(now).time)}
      {item('kr', 'Seul hozir', seoulParts(now).time)}
    </div>
  );
}

/** Dars vaqti ikki shahar bo'yicha (dialog va ro'yxatlar uchun). */
export function DualTime({ startsAt, endsAt, tone = 'light' }: { startsAt: string; endsAt?: string; tone?: 'light' | 'dark' }) {
  const sub = tone === 'dark' ? 'text-white/70' : 'text-stone-500';
  return (
    <span className="block space-y-0.5">
      <span className="flex items-center gap-1.5">
        <Flag country="uz" />
        <span>
          {formatFull(startsAt)}
          {endsAt && `–${formatTime(endsAt)}`}
          <span className={`ml-1 text-xs ${sub}`}>Toshkent</span>
        </span>
      </span>
      <span className="flex items-center gap-1.5">
        <Flag country="kr" />
        <span>
          {formatFullSeoul(startsAt)}
          {endsAt && `–${formatTimeSeoul(endsAt, false)}`}
          <span className={`ml-1 text-xs ${sub}`}>Seul</span>
        </span>
      </span>
    </span>
  );
}

export { formatTimeSeoul } from '../lib/time';
