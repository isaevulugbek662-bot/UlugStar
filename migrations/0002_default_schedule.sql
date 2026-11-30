-- Boshlang'ich haftalik jadval (admin panelidan o'zgartiriladi):
-- Dushanba-Shanba 09:00-19:00, 13:00-14:00 tushlik tanaffusi. Yakshanba - dam olish.
INSERT INTO availability_rules (weekday, start_min, end_min) VALUES
  (0, 540, 1140), (1, 540, 1140), (2, 540, 1140),
  (3, 540, 1140), (4, 540, 1140), (5, 540, 1140);

INSERT INTO break_rules (weekday, start_min, end_min, label) VALUES
  (0, 780, 840, 'Tushlik'), (1, 780, 840, 'Tushlik'), (2, 780, 840, 'Tushlik'),
  (3, 780, 840, 'Tushlik'), (4, 780, 840, 'Tushlik'), (5, 780, 840, 'Tushlik');
