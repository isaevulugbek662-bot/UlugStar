/**
 * Bron mexanizmi.
 *
 * Ortiqcha bron (overbooking) qanday oldini olinadi:
 *  1. `lessons(starts_at) WHERE status='active'` ustidagi UNIQUE indeks bir vaqtda faqat bitta
 *     faol dars bo'lishini kafolatlaydi (individual va guruh bir-biriga to'qnashmaydi).
 *  2. Bron `INSERT ... SELECT ... WHERE (band joylar soni) < capacity` ko'rinishidagi BITTA SQL
 *     ifodasi bilan qo'shiladi. SQLite/D1 da har bir ifoda (va har bir batch) atomar tranzaksiya
 *     sifatida ketma-ket bajariladi, shuning uchun "tekshir-keyin-yoz" poygasi yuzaga kelmaydi.
 *  3. `bookings(lesson_id, phone) WHERE status='confirmed'` UNIQUE indeksi bir o'quvchining bitta
 *     darsga ikki marta yozilishini taqiqlaydi.
 */

export const MAX_UPCOMING_PER_PHONE = 5;

export type BookingError =
  | 'slot_taken'
  | 'lesson_full'
  | 'lesson_not_found'
  | 'already_booked'
  | 'too_many_bookings';

export interface BookingSuccess {
  ok: true;
  bookingId: number;
  lesson: { id: number; type: 'individual' | 'group'; title: string | null; startsAt: string; capacity: number; booked: number };
}

export type BookingResult = BookingSuccess | { ok: false; error: BookingError };

interface Input {
  name: string;
  phone: string;
  now: Date;
}

async function upcomingCount(db: D1Database, phone: string, nowIso: string): Promise<number> {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM bookings b JOIN lessons l ON l.id = b.lesson_id
        WHERE b.phone = ? AND b.status = 'confirmed' AND l.status = 'active' AND l.starts_at > ?`,
    )
    .bind(phone, nowIso)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

async function lessonSummary(db: D1Database, lessonId: number) {
  const l = await db
    .prepare(
      `SELECT l.id, l.type, l.title, l.starts_at, l.capacity,
              (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = l.id AND b.status = 'confirmed') AS booked
         FROM lessons l WHERE l.id = ?`,
    )
    .bind(lessonId)
    .first<{ id: number; type: 'individual' | 'group'; title: string | null; starts_at: string; capacity: number; booked: number }>();
  if (!l) throw new Error('lesson vanished');
  return { id: l.id, type: l.type, title: l.title, startsAt: l.starts_at, capacity: l.capacity, booked: l.booked };
}

export async function bookIndividual(db: D1Database, input: Input & { startsAt: string }): Promise<BookingResult> {
  const nowIso = input.now.toISOString();
  if ((await upcomingCount(db, input.phone, nowIso)) >= MAX_UPCOMING_PER_PHONE) {
    return { ok: false, error: 'too_many_bookings' };
  }

  const [, inserted] = await db.batch<{ id: number; lesson_id: number }>([
    // Slot bo'sh bo'lsa, individual dars yozuvini yaratamiz (UNIQUE indeks poygani to'xtatadi).
    db
      .prepare(
        `INSERT INTO lessons (type, starts_at, capacity)
         SELECT 'individual', ?1, 1
          WHERE NOT EXISTS (SELECT 1 FROM lessons WHERE starts_at = ?1 AND status = 'active')`,
      )
      .bind(input.startsAt),
    // Faqat joy bo'lsa bronni qo'shamiz — bitta atomar ifoda.
    db
      .prepare(
        `INSERT INTO bookings (lesson_id, student_name, phone)
         SELECT l.id, ?2, ?3 FROM lessons l
          WHERE l.starts_at = ?1 AND l.status = 'active' AND l.type = 'individual'
            AND (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = l.id AND b.status = 'confirmed') < l.capacity
         RETURNING id, lesson_id`,
      )
      .bind(input.startsAt, input.name, input.phone),
  ]);

  const row = inserted.results[0];
  if (!row) return { ok: false, error: 'slot_taken' };
  return { ok: true, bookingId: row.id, lesson: await lessonSummary(db, row.lesson_id) };
}

export async function joinGroup(db: D1Database, input: Input & { lessonId: number }): Promise<BookingResult> {
  const nowIso = input.now.toISOString();
  if ((await upcomingCount(db, input.phone, nowIso)) >= MAX_UPCOMING_PER_PHONE) {
    return { ok: false, error: 'too_many_bookings' };
  }

  const row = await db
    .prepare(
      `INSERT INTO bookings (lesson_id, student_name, phone)
       SELECT l.id, ?2, ?3 FROM lessons l
        WHERE l.id = ?1 AND l.status = 'active' AND l.type = 'group' AND l.starts_at > ?4
          AND (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = l.id AND b.status = 'confirmed') < l.capacity
          AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.lesson_id = l.id AND b.phone = ?3 AND b.status = 'confirmed')
       RETURNING id`,
    )
    .bind(input.lessonId, input.name, input.phone, nowIso)
    .first<{ id: number }>();

  if (row) return { ok: true, bookingId: row.id, lesson: await lessonSummary(db, input.lessonId) };

  // Nima uchun muvaffaqiyatsiz bo'lganini aniqlaymiz (faqat xabar uchun; holat o'zgarmaydi).
  const l = await db
    .prepare(
      `SELECT l.capacity, l.status, l.type, l.starts_at,
              (SELECT COUNT(*) FROM bookings b WHERE b.lesson_id = l.id AND b.status = 'confirmed') AS booked,
              EXISTS (SELECT 1 FROM bookings b WHERE b.lesson_id = l.id AND b.phone = ?2 AND b.status = 'confirmed') AS mine
         FROM lessons l WHERE l.id = ?1`,
    )
    .bind(input.lessonId, input.phone)
    .first<{ capacity: number; status: string; type: string; starts_at: string; booked: number; mine: number }>();
  if (!l || l.status !== 'active' || l.type !== 'group' || l.starts_at <= nowIso) {
    return { ok: false, error: 'lesson_not_found' };
  }
  if (l.mine) return { ok: false, error: 'already_booked' };
  return { ok: false, error: 'lesson_full' };
}
