import { request } from './api';

export interface AdminBooking {
  id: number;
  name: string;
  phone: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
  lessonId: number;
  type: 'individual' | 'group';
  title: string | null;
  startsAt: string;
  lessonStatus: 'active' | 'cancelled';
}

export interface AdminLesson {
  id: number;
  title: string;
  startsAt: string;
  capacity: number;
  booked: number;
  participants: { id: number; name: string; phone: string }[];
}

export interface Rule {
  id?: number;
  weekday: number;
  startMin: number;
  endMin: number;
  label?: string | null;
}

export interface ScheduleConfig {
  availability: Rule[];
  breaks: Rule[];
  daysOff: { date: string; reason: string | null }[];
  /** Soatlari alohida belgilangan kunlar */
  dayHours: { date: string; slots: number[] }[];
}

const a = { admin: true } as const;

export const adminApi = {
  me: () => request<{ authenticated: boolean }>('/api/admin/me'),
  login: (password: string) => request('/api/admin/login', { ...a, method: 'POST', json: { password } }),
  logout: () => request('/api/admin/logout', { ...a, method: 'POST' }),
  bookings: (scope: 'upcoming' | 'past') => request<{ bookings: AdminBooking[] }>(`/api/admin/bookings?scope=${scope}`),
  cancelBooking: (id: number) => request(`/api/admin/bookings/${id}`, { ...a, method: 'DELETE' }),
  deleteCancelledBooking: (id: number) => request(`/api/admin/cancelled-bookings/${id}`, { ...a, method: 'DELETE' }),
  deleteAllCancelled: () => request<{ deleted: number }>('/api/admin/cancelled-bookings', { ...a, method: 'DELETE' }),
  setDayHours: (date: string, slots: number[]) => request(`/api/admin/day-hours/${date}`, { ...a, method: 'PUT', json: { slots } }),
  resetDayHours: (date: string) => request(`/api/admin/day-hours/${date}`, { ...a, method: 'DELETE' }),
  lessons: () => request<{ lessons: AdminLesson[] }>('/api/admin/lessons'),
  createLesson: (body: { startsAt: string; title: string; capacity: number }) =>
    request<{ lesson: { id: number } }>('/api/admin/lessons', { ...a, method: 'POST', json: body }),
  updateLesson: (id: number, body: { title?: string; capacity?: number }) =>
    request(`/api/admin/lessons/${id}`, { ...a, method: 'PATCH', json: body }),
  cancelLesson: (id: number) => request(`/api/admin/lessons/${id}`, { ...a, method: 'DELETE' }),
  config: () => request<ScheduleConfig>('/api/admin/schedule-config'),
  putAvailability: (rules: Rule[]) => request('/api/admin/availability', { ...a, method: 'PUT', json: { rules: strip(rules) } }),
  putBreaks: (rules: Rule[]) => request('/api/admin/breaks', { ...a, method: 'PUT', json: { rules: strip(rules) } }),
  addDayOff: (date: string, reason?: string) => request('/api/admin/days-off', { ...a, method: 'POST', json: { date, reason } }),
  removeDayOff: (date: string) => request(`/api/admin/days-off/${date}`, { ...a, method: 'DELETE' }),
  settings: () => request<{ groupCapacity: number; groupTitle: string }>('/api/admin/settings'),
  saveSettings: (body: { groupCapacity: number; groupTitle: string }) => request('/api/admin/settings', { ...a, method: 'PUT', json: body }),
  telegramChats: () =>
    request<{ tokenConfigured: boolean; chatIdConfigured: boolean; chats: { id: number; type: string; name: string; username: string | null }[] }>(
      '/api/admin/telegram-chats',
    ),
  telegramTest: () => request<{ configured: boolean; sent: boolean }>('/api/admin/telegram-test', { ...a, method: 'POST' }),
};

function strip(rules: Rule[]) {
  return rules.map((r) => ({ weekday: r.weekday, startMin: r.startMin, endMin: r.endMin, label: r.label || undefined }));
}
