import { formatLocal } from './time';

export interface TelegramEnv {
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function bookingMessage(b: {
  name: string;
  phone: string;
  startsAt: string;
  type: 'individual' | 'group';
  title: string | null;
  capacity: number;
  booked: number;
}): string {
  const kind =
    b.type === 'group'
      ? `👥 Guruh: <b>${escapeHtml(b.title ?? 'Guruh darsi')}</b> (${b.booked}/${b.capacity})`
      : '👤 Individual dars';
  return [
    '🆕 <b>Yangi bron</b>',
    kind,
    `📅 ${formatLocal(b.startsAt)} (Toshkent vaqti)`,
    `🙍 ${escapeHtml(b.name)}`,
    `📞 ${escapeHtml(b.phone)}`,
  ].join('\n');
}

/** Xabar yuboradi. Xato bo'lsa false qaytaradi (bron jarayonini to'xtatmaydi). */
export async function sendTelegram(env: TelegramEnv, text: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    if (!res.ok) console.error('Telegram error', res.status, await res.text().catch(() => ''));
    return res.ok;
  } catch (err) {
    console.error('Telegram fetch failed', err);
    return false;
  }
}
