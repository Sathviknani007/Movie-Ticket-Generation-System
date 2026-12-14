-- V5__expand_theatre_seats.sql
-- Expand every screen to 112 seats (8 rows A-H x 14 seats) and sync show_seat inventory for active upcoming shows.

INSERT INTO seat (screen_id, seat_row, seat_number, seat_code, seat_type, price_multiplier)
SELECT
    sc.id,
    r.seat_row,
    n.seat_number,
    r.seat_row || n.seat_number::TEXT,
    r.seat_type,
    r.price_multiplier
FROM screen sc
CROSS JOIN (VALUES
    ('A', 'REGULAR',  1.00::NUMERIC(4,2)),
    ('B', 'REGULAR',  1.00::NUMERIC(4,2)),
    ('C', 'REGULAR',  1.00::NUMERIC(4,2)),
    ('D', 'PREMIUM',  1.25::NUMERIC(4,2)),
    ('E', 'PREMIUM',  1.25::NUMERIC(4,2)),
    ('F', 'PREMIUM',  1.25::NUMERIC(4,2)),
    ('G', 'RECLINER', 1.60::NUMERIC(4,2)),
    ('H', 'RECLINER', 1.60::NUMERIC(4,2))
) AS r(seat_row, seat_type, price_multiplier)
CROSS JOIN generate_series(1, 14) AS n(seat_number)
ON CONFLICT (screen_id, seat_code) DO NOTHING;

UPDATE screen sc
SET total_seats = (
    SELECT COUNT(*)
    FROM seat s
    WHERE s.screen_id = sc.id
);

INSERT INTO show_seat (show_id, seat_id, price, status)
SELECT
    sh.id,
    s.id,
    ROUND(sh.base_price * s.price_multiplier, 2),
    'AVAILABLE'
FROM show sh
JOIN seat s ON s.screen_id = sh.screen_id
WHERE sh.status = 'ACTIVE'
  AND sh.show_time > NOW()
ON CONFLICT (show_id, seat_id) DO NOTHING;
