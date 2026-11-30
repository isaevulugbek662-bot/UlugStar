import { z } from 'zod';
import { canonicalIso, isValidDate } from './time';

/** Telefonni E.164 ko'rinishiga keltiradi. O'zbekiston raqamlari uchun +998 avtomatik qo'shiladi. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^[+\d\s()-]+$/.test(trimmed)) return null;
  let digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 9 && !trimmed.startsWith('+')) digits = `998${digits}`;
  if (digits.startsWith('998') && digits.length !== 12) return null;
  // Janubiy Koreya: +82 dan keyin mahalliy "0" yozilmaydi (+82 10 1234 5678)
  if (digits.startsWith('820')) digits = `82${digits.slice(3)}`;
  if (digits.startsWith('82') && (digits.length < 10 || digits.length > 12)) return null;
  // Mamlakat kodisiz mahalliy raqam (masalan, 010...) — qaysi davlat ekani noma'lum
  if (digits.startsWith('0')) return null;
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

// Boshqaruv belgilari va ortiqcha bo'shliqlarni olib tashlash
function cleanText(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
}

export const nameSchema = z
  .string({ message: 'Ism kiritilishi shart' })
  .transform(cleanText)
  .pipe(
    z
      .string()
      .min(2, "Ism kamida 2 ta belgidan iborat bo'lishi kerak")
      .max(80, 'Ism juda uzun')
      .regex(/^[\p{L}\p{M}' .ʻʼ`-]+$/u, "Ismda faqat harflar bo'lishi mumkin"),
  );

export const phoneSchema = z
  .string({ message: 'Telefon raqami kiritilishi shart' })
  .max(32, 'Telefon raqami noto‘g‘ri')
  .transform((v, ctx) => {
    const p = normalizePhone(v);
    if (!p) {
      ctx.addIssue({ code: 'custom', message: 'Telefon raqami noto‘g‘ri. Masalan: +998 90 123 45 67 yoki +82 10 1234 5678' });
      return z.NEVER;
    }
    return p;
  });

export const isoSchema = z
  .string()
  .max(40)
  .transform((v, ctx) => {
    const iso = canonicalIso(v);
    if (!iso) {
      ctx.addIssue({ code: 'custom', message: 'Vaqt noto‘g‘ri' });
      return z.NEVER;
    }
    return iso;
  });

export const dateSchema = z.string().refine(isValidDate, 'Sana noto‘g‘ri (YYYY-MM-DD)');

export const individualBookingSchema = z.object({
  startsAt: isoSchema,
  name: nameSchema,
  phone: phoneSchema,
  website: z.string().max(0).optional(), // honeypot: botlar to'ldiradi
});

export const groupBookingSchema = z.object({
  lessonId: z.number().int().positive(),
  name: nameSchema,
  phone: phoneSchema,
  website: z.string().max(0).optional(),
});

export const loginSchema = z.object({ password: z.string().min(1).max(200) });

export const groupLessonSchema = z.object({
  startsAt: isoSchema,
  title: z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(2, 'Nomi juda qisqa').max(100, 'Nomi juda uzun').regex(/^[^<>]*$/, 'Nomida < > belgilari bo‘lmasin')),
  capacity: z.number().int().min(2, 'Sig‘im kamida 2').max(50, 'Sig‘im ko‘pi bilan 50'),
});

export const groupDefaultsSchema = z.object({
  groupCapacity: groupLessonSchema.shape.capacity,
  groupTitle: groupLessonSchema.shape.title,
});

export const groupLessonUpdateSchema = z.object({
  title: groupLessonSchema.shape.title.optional(),
  capacity: groupLessonSchema.shape.capacity.optional(),
});

const ruleSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startMin: z.number().int().min(0).max(1439),
    endMin: z.number().int().min(1).max(1440),
    label: z.string().transform(cleanText).pipe(z.string().max(60)).optional(),
  })
  .refine((r) => r.endMin > r.startMin, 'Tugash vaqti boshlanishdan keyin bo‘lishi kerak');

export const rulesSchema = z.object({ rules: z.array(ruleSchema).max(100) });

export const dayOffSchema = z.object({
  date: dateSchema,
  reason: z.string().transform(cleanText).pipe(z.string().max(100)).optional(),
});

/** Bitta kun uchun dars boshlanish daqiqalari: 30 daqiqaga karrali, 00:00–23:00, bir-biri bilan ustma-ust tushmaydi. */
export const dayHoursSchema = z.object({
  slots: z
    .array(z.number().int().min(0).max(1380).multipleOf(30, 'Vaqt 30 daqiqaga karrali bo‘lishi kerak'))
    .max(24, 'Bir kunda ko‘pi bilan 24 ta dars')
    .transform((s) => [...new Set(s)].sort((a, b) => a - b))
    .refine((s) => s.every((m, i) => i === 0 || m - s[i - 1] >= 60), 'Darslar ustma-ust tushmasin (orasi kamida 60 daqiqa)'),
});

export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? 'Ma’lumotlar noto‘g‘ri';
}
