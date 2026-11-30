-- Ziya Academy: boshlang'ich sxema
-- Barcha vaqtlar UTC ISO-8601 formatida saqlanadi ("2026-12-01T05:00:00.000Z").
-- Jadval qoidalari (availability/breaks) Asia/Tashkent mahalliy vaqtida, kun boshidan daqiqalarda.

-- Haftalik ish vaqti oynalari. weekday: 0=Dushanba ... 6=Yakshanba
CREATE TABLE availability_rules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  weekday    INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_min  INTEGER NOT NULL CHECK (start_min BETWEEN 0 AND 1439),
  end_min    INTEGER NOT NULL CHECK (end_min BETWEEN 1 AND 1440),
  CHECK (end_min > start_min)
);

-- Haftalik tanaffuslar (shu oraliqqa to'g'ri kelgan slotlar yopiladi)
CREATE TABLE break_rules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  weekday    INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_min  INTEGER NOT NULL CHECK (start_min BETWEEN 0 AND 1439),
  end_min    INTEGER NOT NULL CHECK (end_min BETWEEN 1 AND 1440),
  label      TEXT,
  CHECK (end_min > start_min)
);

-- Dam olish kunlari (mahalliy sana, YYYY-MM-DD)
CREATE TABLE days_off (
  date       TEXT PRIMARY KEY CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  reason     TEXT
);

-- Darslar: har bir 60 daqiqalik band vaqt bitta "lesson".
-- Individual dars bron paytida avtomatik yaratiladi (capacity = 1).
-- Guruh darsini o'qituvchi yaratadi va sig'imini belgilaydi.
CREATE TABLE lessons (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  type       TEXT NOT NULL CHECK (type IN ('individual', 'group')),
  title      TEXT,
  starts_at  TEXT NOT NULL,
  capacity   INTEGER NOT NULL CHECK (capacity BETWEEN 1 AND 50),
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Bir vaqtda faqat bitta faol dars bo'lishi mumkin (o'qituvchi bitta).
-- Bu indeks parallel so'rovlarda ham ikki marta band qilishni baza darajasida taqiqlaydi.
CREATE UNIQUE INDEX uq_lessons_active_start ON lessons (starts_at) WHERE status = 'active';
CREATE INDEX idx_lessons_starts_at ON lessons (starts_at);

CREATE TABLE bookings (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id    INTEGER NOT NULL REFERENCES lessons (id),
  student_name TEXT NOT NULL CHECK (length(student_name) BETWEEN 2 AND 80),
  phone        TEXT NOT NULL CHECK (length(phone) BETWEEN 8 AND 16),
  status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  cancelled_at TEXT
);

-- Bitta o'quvchi (telefon) bitta darsga ikki marta yozila olmaydi.
CREATE UNIQUE INDEX uq_bookings_lesson_phone ON bookings (lesson_id, phone) WHERE status = 'confirmed';
CREATE INDEX idx_bookings_lesson ON bookings (lesson_id, status);
CREATE INDEX idx_bookings_phone ON bookings (phone, status);

-- Admin sessiyalari (faqat token xeshi saqlanadi)
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Oddiy so'rovlar cheklovi (rate limit), qat'iy oynali hisoblagich
CREATE TABLE rate_limits (
  key          TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL
);
