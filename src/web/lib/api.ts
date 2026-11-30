/** O'quvchilar bugundan qancha kun oldinga yozila oladi (≈ 6 oy). Backenddagi BOOKING_HORIZON_DAYS bilan bir xil. */
export const BOOKING_HORIZON_DAYS = 183;

export type SlotStatus ='free' | 'busy' | 'group' | 'full' | 'past';

export interface Slot {
  startsAt: string;
  endsAt: string;
  status: SlotStatus;
  group?: { id: number; title: string; capacity: number; remaining: number };
}

export interface Day {
  date: string;
  weekday: number;
  dayOff: boolean;
  slots: Slot[];
}

export interface ScheduleResponse {
  timezone: string;
  lessonMinutes: number;
  now: string;
  today: string;
  days: Day[];
}

export interface Booking {
  id: number;
  status: 'confirmed';
  type: 'individual' | 'group';
  title: string | null;
  startsAt: string;
  endsAt: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export async function request<T>(path: string, init: RequestInit & { admin?: boolean; json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.json !== undefined) headers.set('content-type', 'application/json');
  if (init.admin) headers.set('x-requested-with', 'ziya-admin');
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers,
      credentials: 'same-origin',
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    });
  } catch {
    throw new ApiError(0, 'Internet aloqasini tekshiring va qayta urinib ko‘ring.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'Xatolik yuz berdi', data?.code);
  return data as T;
}

export const publicApi = {
  schedule: (from: string, days = 7) => request<ScheduleResponse>(`/api/schedule?from=${from}&days=${days}`),
  bookIndividual: (body: { startsAt: string; name: string; phone: string; website?: string }) =>
    request<{ booking: Booking }>('/api/bookings/individual', { method: 'POST', json: body }),
  openGroup: (body: { startsAt: string; name: string; phone: string; website?: string }) =>
    request<{ booking: Booking }>('/api/bookings/open-group', { method: 'POST', json: body }),
  joinGroup: (body: { lessonId: number; name: string; phone: string; website?: string }) =>
    request<{ booking: Booking }>('/api/bookings/group', { method: 'POST', json: body }),
};
