/**
 * Saytni havola orqali ochganda ham ilovadek ishlashi uchun:
 *  - iOS Safari `user-scalable=no` ni e'tiborsiz qoldiradi, shuning uchun ikki barmoqli
 *    kattalashtirish (pinch) va gesture hodisalari JS orqali to'xtatiladi;
 *  - noutbuk sensor panelidagi pinch (Ctrl + g'ildirak) to'xtatiladi;
 *  - matn belgilash/nusxalash menyusi yozish maydonlari va .allow-select dan tashqarida o'chiriladi.
 */
export function enableAppMode(): void {
  const prevent = (e: Event) => e.preventDefault();

  // iOS: pinch-zoom gesture hodisalari
  document.addEventListener('gesturestart', prevent, { passive: false });
  document.addEventListener('gesturechange', prevent, { passive: false });
  document.addEventListener('gestureend', prevent, { passive: false });

  // Ikki va undan ko'p barmoq bilan surish = kattalashtirish urinishi
  document.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    { passive: false },
  );

  // Ikki marta bosib kattalashtirish CSS'dagi `touch-action: pan-x pan-y` bilan o'chirilgan
  // (JS bilan to'xtatilsa, tugmalarni tez bosish ham yutilib ketardi).

  // Sensor panel pinch / Ctrl + sichqoncha g'ildiragi
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) e.preventDefault();
    },
    { passive: false },
  );

  // Uzoq bosish / o'ng tugma menyusi (nusxalash, saqlash) — yozish maydonlaridan tashqari
  document.addEventListener('contextmenu', (e) => {
    if (!isEditable(e.target) && !(e.target instanceof Element && e.target.closest('.allow-select'))) e.preventDefault();
  });

  // Klaviatura orqali nusxalash/belgilash — faqat ruxsat etilgan joylarda
  document.addEventListener('copy', (e) => {
    const sel = window.getSelection();
    const node = sel?.anchorNode instanceof Element ? sel.anchorNode : sel?.anchorNode?.parentElement;
    if (!isEditable(document.activeElement) && !node?.closest('.allow-select')) e.preventDefault();
  });
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}
