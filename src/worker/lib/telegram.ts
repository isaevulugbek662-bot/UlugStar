import { SEOUL_OFFSET_MIN, formatLocal } from './time';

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
  const header = b.type === 'group' && b.booked === 1 ? '🆕 <b>Yangi guruh ochildi</b>' : '🆕 <b>Yangi bron</b>';
  return [
    header,
    kind,
    `📅 ${formatLocal(b.startsAt)} — Toshkent 🇺🇿`,
    `🕘 ${formatLocal(b.startsAt, SEOUL_OFFSET_MIN)} — Seul 🇰🇷`,
    `🙍 ${escapeHtml(b.name)}`,
    `📞 ${escapeHtml(b.phone)}`,
  ].join('\n');
}

export interface TelegramChat {
  id: number;
  type: string;
  name: string;
  username: string | null;
}

/** getUpdates javobidan botga yozgan noyob chatlarni ajratib oladi. */
export function extractChats(updates: unknown): TelegramChat[] {
  const result = (updates as { result?: unknown[] })?.result;
  if (!Array.isArray(result)) return [];
  const chats = new Map<number, TelegramChat>();
  for (const u of result as Record<string, any>[]) {
    const chat = (u.message ?? u.edited_message ?? u.channel_post ?? u.my_chat_member)?.chat;
    if (!chat || typeof chat.id !== 'number') continue;
    const name = chat.title ?? [chat.first_name, chat.last_name].filter(Boolean).join(' ') ?? '';
    chats.set(chat.id, { id: chat.id, type: String(chat.type ?? ''), name: String(name), username: chat.username ?? null });
  }
  return [...chats.values()];
}

/** Botga oxirgi yozgan chatlarni Telegram'dan so'raydi (token serverdan chiqmaydi). */
export async function fetchRecentChats(env: TelegramEnv, fetchImpl: typeof fetch = fetch): Promise<TelegramChat[] | null> {
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  const res = await fetchImpl(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getUpdates?limit=100`);
  if (!res.ok) throw new Error(`Telegram getUpdates ${res.status}`);
  return extractChats(await res.json());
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
