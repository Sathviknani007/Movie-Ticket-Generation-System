-- V1__init_schema.sql
-- Normalized PostgreSQL schema for Movie Ticket Generation System

CREATE TABLE customer (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(30)  NOT NULL DEFAULT 'CUSTOMER',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customer_email ON customer (email);

CREATE TABLE theatre (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    address         VARCHAR(300) NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_theatre_city ON theatre (city);

CREATE TABLE screen (
    id              BIGSERIAL PRIMARY KEY,
    theatre_id      BIGINT       NOT NULL REFERENCES theatre (id) ON DELETE CASCADE,
    name            VARCHAR(80)  NOT NULL,
    total_seats     INT          NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_screen_theatre_name UNIQUE (theatre_id, name)
);

CREATE INDEX idx_screen_theatre ON screen (theatre_id);

CREATE TABLE seat (
    id                  BIGSERIAL PRIMARY KEY,
    screen_id           BIGINT        NOT NULL REFERENCES screen (id) ON DELETE CASCADE,
    seat_row            VARCHAR(5)    NOT NULL,
    seat_number         INT           NOT NULL,
    seat_code           VARCHAR(15)   NOT NULL,
    seat_type           VARCHAR(20)   NOT NULL DEFAULT 'REGULAR',
    price_multiplier    NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
    CONSTRAINT uq_seat_screen_code UNIQUE (screen_id, seat_code)
);

CREATE INDEX idx_seat_screen ON seat (screen_id);

CREATE TABLE show (
    id              BIGSERIAL PRIMARY KEY,
    tmdb_movie_id   BIGINT         NOT NULL,
    movie_title     VARCHAR(255)   NOT NULL,
    poster_url      VARCHAR(500),
    language        VARCHAR(40)    NOT NULL DEFAULT 'English',
    screen_id       BIGINT         NOT NULL REFERENCES screen (id) ON DELETE CASCADE,
    show_time       TIMESTAMPTZ    NOT NULL,
    end_time        TIMESTAMPTZ    NOT NULL,
    base_price      NUMERIC(10, 2) NOT NULL,
    status          VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_show_movie ON show (tmdb_movie_id);
CREATE INDEX idx_show_screen_time ON show (screen_id, show_time);
CREATE INDEX idx_show_status_time ON show (status, show_time);

CREATE TABLE booking (
    id                   BIGSERIAL PRIMARY KEY,
    booking_reference    VARCHAR(40)    NOT NULL UNIQUE,
    customer_id          BIGINT         NOT NULL REFERENCES customer (id),
    show_id              BIGINT         NOT NULL REFERENCES show (id),
    status               VARCHAR(20)    NOT NULL DEFAULT 'PENDING',
    total_amount         NUMERIC(10, 2) NOT NULL,
    currency             VARCHAR(10)    NOT NULL DEFAULT 'INR',
    expires_at           TIMESTAMPTZ    NOT NULL,
    cancelled_at         TIMESTAMPTZ,
    cancellation_reason  VARCHAR(300),
    created_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_booking_customer ON booking (customer_id, created_at DESC);
CREATE INDEX idx_booking_show ON booking (show_id);
CREATE INDEX idx_booking_status_expires ON booking (status, expires_at);

CREATE TABLE show_seat (
    id                    BIGSERIAL PRIMARY KEY,
    show_id               BIGINT         NOT NULL REFERENCES show (id) ON DELETE CASCADE,
    seat_id               BIGINT         NOT NULL REFERENCES seat (id) ON DELETE CASCADE,
    price                 NUMERIC(10, 2) NOT NULL,
    status                VARCHAR(20)    NOT NULL DEFAULT 'AVAILABLE',
    locked_until          TIMESTAMPTZ,
    locked_by_booking_id  BIGINT REFERENCES booking (id) ON DELETE SET NULL,
    version               BIGINT         NOT NULL DEFAULT 0,
    CONSTRAINT uq_show_seat UNIQUE (show_id, seat_id)
);

CREATE INDEX idx_show_seat_show_status ON show_seat (show_id, status);
CREATE INDEX idx_show_seat_locked_booking ON show_seat (locked_by_booking_id);

CREATE TABLE booking_seat (
    id              BIGSERIAL PRIMARY KEY,
    booking_id      BIGINT         NOT NULL REFERENCES booking (id) ON DELETE CASCADE,
    show_seat_id    BIGINT         NOT NULL REFERENCES show_seat (id),
    seat_code       VARCHAR(15)    NOT NULL,
    price           NUMERIC(10, 2) NOT NULL,
    CONSTRAINT uq_booking_seat UNIQUE (booking_id, show_seat_id)
);

CREATE INDEX idx_booking_seat_booking ON booking_seat (booking_id);

CREATE TABLE payment (
    id                      BIGSERIAL PRIMARY KEY,
    booking_id              BIGINT         NOT NULL REFERENCES booking (id),
    customer_id             BIGINT         NOT NULL REFERENCES customer (id),
    razorpay_order_id       VARCHAR(100)   NOT NULL UNIQUE,
    razorpay_payment_id     VARCHAR(100)   UNIQUE,
    razorpay_signature      VARCHAR(255),
    razorpay_refund_id      VARCHAR(100),
    amount                  NUMERIC(10, 2) NOT NULL,
    currency                VARCHAR(10)    NOT NULL DEFAULT 'INR',
    status                  VARCHAR(30)    NOT NULL DEFAULT 'CREATED',
    refund_status           VARCHAR(30)    NOT NULL DEFAULT 'NONE',
    failure_reason          VARCHAR(500),
    last_webhook_event_id   VARCHAR(120),
    created_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_booking ON payment (booking_id);
CREATE INDEX idx_payment_customer ON payment (customer_id);
CREATE INDEX idx_payment_order_id ON payment (razorpay_order_id);

CREATE TABLE ticket (
    id                  BIGSERIAL PRIMARY KEY,
    ticket_code         VARCHAR(40)  NOT NULL UNIQUE,
    booking_id          BIGINT       NOT NULL UNIQUE REFERENCES booking (id),
    customer_id         BIGINT       NOT NULL REFERENCES customer (id),
    verification_token  VARCHAR(128) NOT NULL UNIQUE,
    status              VARCHAR(20)  NOT NULL DEFAULT 'VALID',
    issued_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    cancelled_at        TIMESTAMPTZ
);

CREATE INDEX idx_ticket_token ON ticket (verification_token);
CREATE INDEX idx_ticket_customer ON ticket (customer_id);

CREATE TABLE notification_log (
    id               BIGSERIAL PRIMARY KEY,
    customer_id      BIGINT REFERENCES customer (id) ON DELETE SET NULL,
    booking_id       BIGINT REFERENCES booking (id) ON DELETE SET NULL,
    type             VARCHAR(50)  NOT NULL,
    recipient_email  VARCHAR(180) NOT NULL,
    status           VARCHAR(20)  NOT NULL,
    error_message    VARCHAR(500),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_booking ON notification_log (booking_id);
