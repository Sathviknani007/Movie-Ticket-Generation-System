# Movie Ticket Generation System — Backend

Customer-facing Spring Boot 3 REST API for browsing TMDB movies, reserving theatre seats with concurrency protection, paying via an internal Mock Payment Gateway, generating ZXing QR codes & OpenPDF tickets, and sending SMTP email confirmations.

## Tech Stack

- **Java 21** + **Spring Boot 3.4.3** (Web, Data JPA, Security, Validation, Mail, Cache)
- **PostgreSQL** + **Flyway** (`V1__init_schema.sql`, `V2__seed_data.sql`, `V3__mock_payment_gateway.sql`)
- **JWT** (`jjwt` 0.12.6) in `HttpOnly` cookies + SPA CSRF (`XSRF-TOKEN`)
- **TMDB API** via Spring `RestClient`
- **Mock Payment Gateway** (internal service for development & hackathon demonstration; no real financial transactions)
- **ZXing** (`3.5.3`) for QR codes + **OpenPDF** (`2.0.3`) for PDF tickets
- **Springdoc OpenAPI / Swagger UI** (`2.8.5`)
- **JUnit 5** + **Mockito** + **H2** (PostgreSQL compatibility mode for automated tests)

## Database Setup (PostgreSQL)

1. Ensure PostgreSQL is running locally on port `5432`.
2. Create the database:
   ```sql
   CREATE DATABASE movie_ticket_db;
   ```
3. Flyway automatically runs `src/main/resources/db/migration/V1__init_schema.sql` and `V2__seed_data.sql` on startup, creating all tables, constraints, indexes, sample theatres, screens, seat layouts, and upcoming shows.

## Environment Variables

Copy `.env.example` to `.env` (or export variables in your shell/IDE) and fill in your credentials:

- `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- `TMDB_ACCESS_TOKEN` (or `TMDB_API_KEY`)
- `JWT_SECRET` (minimum 32 characters)
- `PAYMENT_CURRENCY` (default `INR`; no external payment credentials required)
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`
- `FRONTEND_ORIGIN` (default `http://localhost:5173`), `APP_BASE_URL` (default `http://localhost:8080`)

## Running the Application

```bash
cd backend
mvn spring-boot:run
```

## Running Automated Tests

The test suite uses H2 in-memory database and mocks for TMDB and SMTP (payment uses the internal Mock Payment Gateway):

```bash
cd backend
.\mvnw.cmd test
```

## API Documentation

- **Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON:** `http://localhost:8080/v3/api-docs`
- **Frontend API Contract:** [docs/api-contract.md](docs/api-contract.md)

## Cancellation & Refund Rules

- `PENDING` bookings can be cancelled anytime before expiry; reserved seats are immediately released.
- `CONFIRMED` bookings can be cancelled up to `BOOKING_CANCELLATION_CUTOFF_HOURS` (default `2` hours) before `showTime`.
- Cancelling a `CONFIRMED` booking:
  1. Marks the booking `CANCELLED` and releases seats back to `AVAILABLE`.
  2. Marks the issued `Ticket` as `CANCELLED` (causing `/api/v1/tickets/verify/{token}` to reject it).
  3. Processes a mock refund for the successful payment and tracks `refundStatus` (`PROCESSED`) separately from `bookingStatus`.
  4. Sends a cancellation confirmation email.
