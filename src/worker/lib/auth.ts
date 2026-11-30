/**
 * Admin autentifikatsiyasi.
 *  - Parol xeshi Worker secret'ida saqlanadi: ADMIN_PASSWORD_HASH = "pbkdf2$<iter>$<saltHex>$<hashHex>"
 *    (`npm run hash-password` bilan yaratiladi). Ochiq parol hech qayerda saqlanmaydi.
 *  - Muvaffaqiyatli kirishda tasodifiy 256-bit token beriladi; bazada faqat uning SHA-256 xeshi saqlanadi.
 *  - Cookie: HttpOnly, Secure (HTTPS da), SameSite=Strict, Path=/api/admin.
 */

const enc = new TextEncoder();

export const SESSION_COOKIE = 'zya_admin';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) throw new Error('bad hex');
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string, iterations = 100_000): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(await pbkdf2(password, salt, iterations))}`;
}

export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  // Cloudflare Workers PBKDF2 uchun maksimal 100 000 iteratsiyaga ruxsat beradi.
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 100_000) return false;
  try {
    const actual = await pbkdf2(password, fromHex(parts[2]), iterations);
    return timingSafeEqual(actual, fromHex(parts[3]));
  } catch {
    return false;
  }
}

export async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(value)));
}

export async function createSession(db: D1Database, now = new Date()): Promise<string> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const expires = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  await db.batch([
    db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').bind(now.toISOString()),
    db.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').bind(await sha256Hex(token), expires),
  ]);
  return token;
}

export async function isValidSession(db: D1Database, token: string | undefined, now = new Date()): Promise<boolean> {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return false;
  const row = await db
    .prepare('SELECT 1 AS ok FROM admin_sessions WHERE token_hash = ? AND expires_at > ?')
    .bind(await sha256Hex(token), now.toISOString())
    .first();
  return !!row;
}

export async function destroySession(db: D1Database, token: string | undefined): Promise<void> {
  if (!token) return;
  await db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run();
}
