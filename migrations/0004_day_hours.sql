-- Bitta aniq sana uchun maxsus dars soatlari.
-- Agar sana shu jadvalda bo'lsa, o'sha kuni haftalik ish vaqti va tanaffuslar o'rniga aynan shu soatlar ishlatiladi.
-- slot_minutes: darslar boshlanadigan daqiqalar (Toshkent vaqti, kun boshidan) JSON massivi, masalan [540,600,840].
-- Bo'sh massiv [] — o'sha kuni dars yo'q.
CREATE TABLE day_hours (
  date         TEXT PRIMARY KEY CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  slot_minutes TEXT NOT NULL CHECK (json_valid(slot_minutes) AND json_type(slot_minutes) = 'array'),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
