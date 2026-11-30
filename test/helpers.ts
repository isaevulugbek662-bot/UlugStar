import { SELF, env } from 'cloudflare:test';

let ipCounter = 0;
/** Har bir so'rov uchun alohida IP — rate limit testlarga xalaqit bermasligi uchun. */
export function nextIp(): string {
  ipCounter++;
  return `10.0.${Math.floor(ipCounter / 250)}.${ipCounter % 250}`;
}

export interface ApiOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  ip?: string;
  headers?: Record<string, string>;
  admin?: boolean;
}

export async function api(path: string, opts: ApiOptions = {}) {
  const headers: Record<string, string> = { 'CF-Connecting-IP': opts.ip ?? nextIp(), ...opts.headers };
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.admin) headers['x-requested-with'] = 'ziya-admin';
  const res = await SELF.fetch(`https://ziya.test${path}`, {
    method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json, headers: res.headers };
}

export async function login(): Promise<string> {
  const res = await api('/api/admin/login', { body: { password: env.TEST_ADMIN_PASSWORD }, admin: true });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.json)}`);
  const setCookie = res.headers.get('set-cookie') ?? '';
  return setCookie.split(';')[0];
}

export interface Slot {
  startsAt: string;
  status: string;
  group?: { id: number; title: string; capacity: number; remaining: number };
}

export async function scheduleSlots(from?: string, days = 14): Promise<Slot[]> {
  const q = new URLSearchParams({ days: String(days) });
  if (from) q.set('from', from);
  const res = await api(`/api/schedule?${q}`);
  if (res.status !== 200) throw new Error(`schedule failed: ${res.status}`);
  return res.json.days.flatMap((d: { slots: Slot[] }) => d.slots);
}

/** Kelajakdagi n-chi bo'sh slot (testlar bir-birining slotini olmasligi uchun "skip" bilan). */
export async function freeSlot(skip = 0): Promise<string> {
  const free = (await scheduleSlots()).filter((s) => s.status === 'free');
  if (free.length <= skip) throw new Error('no free slot');
  return free[skip].startsAt;
}

export const student = (i: number) => ({ name: `Talaba ${String.fromCharCode(65 + (i % 26))}`, phone: `+99890${String(1000000 + i).slice(-7)}` });
