-- V2__seed_data.sql
-- Reproducible seed data for theatres, screens, seat layouts, and upcoming shows

INSERT INTO theatre (id, name, city, address) VALUES
(1, 'PVR Icon: Orion Mall', 'Bengaluru', 'Dr Rajkumar Rd, Rajajinagar, Bengaluru 560055'),
(2, 'INOX: Garuda Mall', 'Bengaluru', 'Magrath Rd, Ashok Nagar, Bengaluru 560025'),
(3, 'Cinepolis: Nexus Shantiniketan', 'Bengaluru', 'ITPL Main Rd, Whitefield, Bengaluru 560048');

SELECT setval('theatre_id_seq', (SELECT MAX(id) FROM theatre));

INSERT INTO screen (id, theatre_id, name, total_seats) VALUES
(1, 1, 'Screen 1 - IMAX', 40),
(2, 1, 'Screen 2 - Gold', 30),
(3, 2, 'Audi 1 - Dolby', 40),
(4, 3, 'Screen 1 - 4DX', 30);

SELECT setval('screen_id_seq', (SELECT MAX(id) FROM screen));

-- Generate 40 seats (Rows A-D, 10 seats each) for Screen 1 and Screen 3
INSERT INTO seat (screen_id, seat_row, seat_number, seat_code, seat_type, price_multiplier)
SELECT s_id, r.row_label, n.num, r.row_label || n.num,
       CASE
           WHEN r.row_label = 'D' THEN 'RECLINER'
           WHEN r.row_label = 'C' THEN 'PREMIUM'
           ELSE 'REGULAR'
       END,
       CASE
           WHEN r.row_label = 'D' THEN 1.50
           WHEN r.row_label = 'C' THEN 1.25
           ELSE 1.00
       END
FROM (VALUES (1), (3)) AS screens(s_id)
CROSS JOIN (VALUES ('A'), ('B'), ('C'), ('D')) AS r(row_label)
CROSS JOIN generate_series(1, 10) AS n(num);

-- Generate 30 seats (Rows A-C, 10 seats each) for Screen 2 and Screen 4
INSERT INTO seat (screen_id, seat_row, seat_number, seat_code, seat_type, price_multiplier)
SELECT s_id, r.row_label, n.num, r.row_label || n.num,
       CASE
           WHEN r.row_label = 'C' THEN 'RECLINER'
           WHEN r.row_label = 'B' THEN 'PREMIUM'
           ELSE 'REGULAR'
       END,
       CASE
           WHEN r.row_label = 'C' THEN 1.50
           WHEN r.row_label = 'B' THEN 1.25
           ELSE 1.00
       END
FROM (VALUES (2), (4)) AS screens(s_id)
CROSS JOIN (VALUES ('A'), ('B'), ('C')) AS r(row_label)
CROSS JOIN generate_series(1, 10) AS n(num);

-- Sample upcoming shows linked to real TMDB movie IDs
INSERT INTO show (id, tmdb_movie_id, movie_title, poster_url, language, screen_id, show_time, end_time, base_price, status) VALUES
(1, 27205, 'Inception', 'https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', 'English', 1, NOW() + INTERVAL '1 day' + INTERVAL '10 hours', NOW() + INTERVAL '1 day' + INTERVAL '12 hours 30 minutes', 250.00, 'ACTIVE'),
(2, 157336, 'Interstellar', 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', 'English', 1, NOW() + INTERVAL '1 day' + INTERVAL '15 hours', NOW() + INTERVAL '1 day' + INTERVAL '18 hours', 280.00, 'ACTIVE'),
(3, 155, 'The Dark Knight', 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg', 'English', 2, NOW() + INTERVAL '2 days' + INTERVAL '14 hours', NOW() + INTERVAL '2 days' + INTERVAL '16 hours 40 minutes', 240.00, 'ACTIVE'),
(4, 27205, 'Inception', 'https://image.tmdb.org/t/p/w500/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg', 'English', 3, NOW() + INTERVAL '2 days' + INTERVAL '18 hours', NOW() + INTERVAL '2 days' + INTERVAL '20 hours 30 minutes', 220.00, 'ACTIVE'),
(5, 693134, 'Dune: Part Two', 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', 'English', 4, NOW() + INTERVAL '3 days' + INTERVAL '17 hours', NOW() + INTERVAL '3 days' + INTERVAL '19 hours 50 minutes', 300.00, 'ACTIVE');

SELECT setval('show_id_seq', (SELECT MAX(id) FROM show));

-- Initialize show_seat inventory for each seeded show
INSERT INTO show_seat (show_id, seat_id, price, status, version)
SELECT sh.id, st.id, ROUND(sh.base_price * st.price_multiplier, 2), 'AVAILABLE', 0
FROM show sh
JOIN seat st ON st.screen_id = sh.screen_id;
