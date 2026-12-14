-- V4__seed_additional_cities.sql
-- Seed additional cities (Hyderabad, Mumbai, Delhi, Chennai) with theatres, screens, seats, shows, and show_seat inventory.

DO $$
DECLARE
    v_theatre_id BIGINT;
    v_screen_id  BIGINT;
    v_show_id    BIGINT;
    v_movie      RECORD;
    v_day_offset INT;
    v_t          RECORD;
BEGIN
    FOR v_t IN
        SELECT * FROM (VALUES
            ('AMB Cinemas: Gachibowli', 'Hyderabad', 'Gachibowli - Miyapur Rd, Kondapur, Hyderabad, Telangana 500084'),
            ('PVR ICON: Hitech City', 'Hyderabad', 'Next Galleria Mall, Madhapur, Hyderabad, Telangana 500081'),
            ('PVR ICON: Phoenix Palladium', 'Mumbai', '462 Senapati Bapat Marg, Lower Parel, Mumbai, Maharashtra 400013'),
            ('INOX Megaplex: Inorbit Malad', 'Mumbai', 'New Link Rd, Malad West, Mumbai, Maharashtra 400064'),
            ('PVR Director''s Cut: Vasant Kunj', 'Delhi', 'Ambience Mall, Nelson Mandela Marg, New Delhi, Delhi 110070'),
            ('SPI Palazzo: Forum Vijaya Mall', 'Chennai', '183 NSK Salai, Vadapalani, Chennai, Tamil Nadu 600026')
        ) AS t(name, city, address)
    LOOP
        IF NOT EXISTS (
            SELECT 1 FROM theatre WHERE name = v_t.name AND city = v_t.city
        ) THEN
            INSERT INTO theatre (name, city, address)
            VALUES (v_t.name, v_t.city, v_t.address)
            RETURNING id INTO v_theatre_id;

            INSERT INTO screen (theatre_id, name, total_seats)
            VALUES (v_theatre_id, 'Screen 1', 30)
            RETURNING id INTO v_screen_id;

            -- Insert 30 seats (Rows A=REGULAR, B=PREMIUM, C=RECLINER, 10 seats each)
            INSERT INTO seat (screen_id, seat_row, seat_number, seat_code, seat_type, price_multiplier)
            SELECT
                v_screen_id,
                r.seat_row,
                n.seat_number,
                r.seat_row || n.seat_number::TEXT,
                r.seat_type,
                r.price_multiplier
            FROM (VALUES
                ('A', 'REGULAR',  1.00::NUMERIC(4,2)),
                ('B', 'PREMIUM',  1.25::NUMERIC(4,2)),
                ('C', 'RECLINER', 1.60::NUMERIC(4,2))
            ) AS r(seat_row, seat_type, price_multiplier)
            CROSS JOIN generate_series(1, 10) AS n(seat_number);

            -- Create upcoming shows for up to 3 distinct movies already present in show
            v_day_offset := 0;
            FOR v_movie IN
                SELECT DISTINCT ON (tmdb_movie_id)
                    tmdb_movie_id, movie_title, poster_url, language, base_price
                FROM show
                ORDER BY tmdb_movie_id, id
                LIMIT 3
            LOOP
                v_day_offset := v_day_offset + 1;

                INSERT INTO show (
                    tmdb_movie_id, movie_title, poster_url, language,
                    screen_id, show_time, end_time, base_price, status
                )
                VALUES (
                    v_movie.tmdb_movie_id,
                    v_movie.movie_title,
                    v_movie.poster_url,
                    v_movie.language,
                    v_screen_id,
                    date_trunc('hour', NOW() + (v_day_offset || ' days')::INTERVAL) + INTERVAL '4 hours',
                    date_trunc('hour', NOW() + (v_day_offset || ' days')::INTERVAL) + INTERVAL '6 hours 30 minutes',
                    v_movie.base_price,
                    'ACTIVE'
                )
                RETURNING id INTO v_show_id;

                INSERT INTO show_seat (show_id, seat_id, price, status)
                SELECT
                    v_show_id,
                    s.id,
                    ROUND(v_movie.base_price * s.price_multiplier, 2),
                    'AVAILABLE'
                FROM seat s
                WHERE s.screen_id = v_screen_id;
            END LOOP;
        END IF;
    END LOOP;
END $$;
