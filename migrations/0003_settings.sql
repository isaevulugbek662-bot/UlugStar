-- Umumiy sozlamalar (kalit-qiymat).
-- O'quvchi bo'sh vaqtda "Guruh" ni tanlab yangi guruh ochganda shu sig'im va nom ishlatiladi.
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO settings (key, value) VALUES
  ('group_default_capacity', '6'),
  ('group_default_title', 'Koreys tili — guruh');
