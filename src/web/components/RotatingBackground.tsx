import { useEffect, useState } from 'react';
import type { Background } from '../lib/backgrounds';

const SHADE: Record<Background['shade'], string> = {
  light: 'bg-linear-to-b from-black/50 via-black/15 to-black/60',
  medium: 'bg-linear-to-b from-black/60 via-black/30 to-black/65',
  strong: 'bg-linear-to-b from-black/75 via-black/55 to-black/75',
};

const ROTATE_MS = 40_000;

function preload(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.src = src;
  });
}

/**
 * O'quvchilar sahifasi uchun almashinib turadigan orqa fon:
 *  - har bir tashrifda tasodifiy rasm;
 *  - har 40 soniyada keyingi rasm oldindan yuklanib, ohista almashadi;
 *  - sahifa ko'rinmayotganda yoki "kamroq harakat" sozlamasida almashmaydi.
 */
export function RotatingBackground({ images }: { images: Background[] }) {
  const [index, setIndex] = useState(() => Math.floor(Math.random() * images.length));
  const [prev, setPrev] = useState<number | null>(null);

  useEffect(() => {
    if (images.length < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const next = (index + 1 + Math.floor(Math.random() * (images.length - 1))) % images.length;
      await preload(images[next].src);
      if (cancelled) return;
      setPrev(index);
      setIndex(next);
    }, ROTATE_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [index, images]);

  // Eski qatlamni o'tish tugagach olib tashlaymiz
  useEffect(() => {
    if (prev === null) return;
    const t = setTimeout(() => setPrev(null), 2000);
    return () => clearTimeout(t);
  }, [prev]);

  const layer = (i: number, animate: boolean) => {
    const bg = images[i];
    return (
      <div key={bg.src} className={`absolute inset-0 ${animate ? 'animate-bg-fade' : ''}`} style={{ backgroundColor: bg.fallback }}>
        <img src={bg.src} alt="" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: bg.focus }} />
        <div className={`absolute inset-0 ${SHADE[bg.shade]}`} />
      </div>
    );
  };

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 bg-stone-950">
      {prev !== null && layer(prev, false)}
      {layer(index, prev !== null)}
    </div>
  );
}
