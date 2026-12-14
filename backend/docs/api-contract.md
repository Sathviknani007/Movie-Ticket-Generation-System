# Movie Ticket Generation System — Frontend-Backend API Contract

**Base URL:** `http://localhost:8080/api/v1` (or `APP_BASE_URL/api/v1`)  
**Swagger UI:** `http://localhost:8080/swagger-ui.html`  
**OpenAPI JSON:** `http://localhost:8080/v3/api-docs`  

---

## 1. Authentication, Cookies & CSRF

- **Role:** Only `CUSTOMER` exists.
- **JWT Cookie:** On `POST /auth/login`, the backend sets an `HttpOnly` cookie (`mtb_auth_token` by default). The JWT is **not** returned in the JSON body.
- **Frontend Requests:** Always send requests with `credentials: 'include'` (Fetch) or `withCredentials: true` (Axios).
- **CSRF Protection:** State-changing requests (`POST`, `PUT`, `DELETE`) after login require the `X-XSRF-TOKEN` header matching the `XSRF-TOKEN` cookie.
  - Call `GET /api/v1/auth/csrf` once on app load (or read `document.cookie` for `XSRF-TOKEN`) and attach it as `X-XSRF-TOKEN`.
  - `/auth/register` and `/auth/login` are CSRF-exempt.

---

## 2. Standard Response & Error Format

### Success Wrapper
```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "timestamp": "2026-12-14T10:00:00Z"
}
```

### Error Wrapper
```json
{
  "success": false,
  "errorCode": "SEAT_CONFLICT",
  "message": "Seat A1 is already booked",
  "fieldErrors": {
    "email": "Please provide a valid email address"
  },
  "path": "/api/v1/bookings",
  "timestamp": "2026-12-14T10:00:00Z"
}
```

Common `errorCode` values: `VALIDATION_ERROR` (400), `BOOKING_ERROR` (400), `UNAUTHORIZED` / `INVALID_CREDENTIALS` (401), `ACCESS_DENIED` (403), `RESOURCE_NOT_FOUND` (404), `DUPLICATE_RESOURCE` / `SEAT_CONFLICT` / `CONCURRENCY_CONFLICT` / `PAYMENT_ALREADY_PROCESSED` (409), `TMDB_API_ERROR` / `TMDB_TIMEOUT` (502).

---

## 3. Endpoints

### AUTH

#### `POST /auth/register` (Public)
Request:
```json
{
  "name": "Alice Smith",
  "email": "alice@example.com",
  "password": "StrongPassword123!"
}
```
Response `201 Created`:
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "customerId": 1,
    "name": "Alice Smith",
    "email": "alice@example.com",
    "role": "CUSTOMER"
  }
}
```

#### `POST /auth/login` (Public)
Request:
```json
{
  "email": "alice@example.com",
  "password": "StrongPassword123!"
}
```
Response `200 OK` (sets `Set-Cookie: mtb_auth_token=...; HttpOnly; Path=/`):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "customerId": 1,
    "name": "Alice Smith",
    "email": "alice@example.com",
    "role": "CUSTOMER"
  }
}
```

#### `POST /auth/logout` (Public)
Response `200 OK` (clears `mtb_auth_token` cookie).

#### `GET /auth/me` (Authenticated)
Response `200 OK` -> `{ customerId, name, email, role }`.

#### `GET /auth/csrf` (Public)
Response `200 OK` -> `{ headerName, parameterName, token }` and sets `XSRF-TOKEN` cookie.

---

### CUSTOMER

#### `GET /customers/me` (Authenticated)
Response `200 OK` -> `{ customerId, name, email, role, createdAt }`.

#### `PUT /customers/me` (Authenticated)
Request: `{ "name": "Alice Updated" }`  
Response `200 OK` -> updated `CustomerProfileDTO`.

---

### MOVIES (TMDB-backed, Public)

- `GET /movies?page=1`
- `GET /movies/popular?page=1`
- `GET /movies/trending?page=1`
- `GET /movies/search?query=inception&page=1`
- `GET /movies/{movieId}`

List response (`MoviePageDTO`):
```json
{
  "success": true,
  "data": {
    "page": 1,
    "totalPages": 10,
    "totalResults": 200,
    "movies": [
      {
        "movieId": 27205,
        "title": "Inception",
        "overview": "...",
        "posterUrl": "https://image.tmdb.org/t/p/w500/...",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/...",
        "releaseDate": "2010-07-16",
        "language": "en",
        "rating": 8.4,
        "voteCount": 35000,
        "genres": ["Action", "Science Fiction"]
      }
    ]
  }
}
```

---

### THEATRES & SHOWS (Public)

- `GET /theatres?city=Bengaluru` -> `List<TheatreSummaryDTO>`
- `GET /theatres/{theatreId}` -> `TheatreDetailDTO` (includes `screens`)
- `GET /shows?tmdbMovieId=27205&theatreId=1&city=Bengaluru` -> `List<ShowSummaryDTO>`
- `GET /shows/{showId}` -> `ShowSummaryDTO`
- `GET /shows/{showId}/seats` -> `ShowSeatsLayoutDTO`:
```json
{
  "success": true,
  "data": {
    "showId": 1,
    "movieTitle": "Inception",
    "theatreName": "PVR Icon: Orion Mall",
    "screenName": "Screen 1 - IMAX",
    "showTime": "2026-12-15T10:00:00Z",
    "seats": [
      {
        "showSeatId": 1,
        "seatId": 1,
        "seatRow": "A",
        "seatNumber": 1,
        "seatCode": "A1",
        "seatType": "REGULAR",
        "price": 250.00,
        "status": "AVAILABLE"
      }
    ]
  }
}
```
Seat `status` values: `AVAILABLE`, `LOCKED`, `BOOKED`.

---

### BOOKINGS (Authenticated)

#### `POST /bookings`
Request:
```json
{
  "showId": 1,
  "showSeatIds": [1, 2]
}
```
Response `201 Created`: `BookingResponseDTO` (`status: "PENDING"`, `expiresAt` 10 minutes from creation, `totalAmount` calculated server-side).

#### `GET /bookings/my`
Response `200 OK`: `List<BookingResponseDTO>`.

#### `GET /bookings/{bookingId}`
Response `200 OK`: `BookingResponseDTO`.

#### `POST /bookings/{bookingId}/cancel`
Request (optional): `{ "reason": "Change of plans" }`  
Response `200 OK`: `BookingResponseDTO` (`status: "CANCELLED"`).  
**Cancellation Policy:** Confirmed bookings can be cancelled up to `CANCELLATION_CUTOFF_HOURS` (default 2 hours) before showtime. Eligible cancellations release seats, invalidate the ticket, and process a mock refund.

---

### PAYMENTS (Internal Mock Payment Gateway)

> **Note:** This is a MOCK payment gateway for development and hackathon demonstration only. It does not process real financial transactions.

#### `POST /payments/initiate` (Authenticated)
Request (amount is always calculated server-side from the booking):
```json
{
  "bookingId": 10
}
```
Response `200 OK`:
```json
{
  "success": true,
  "message": "Mock payment initiated",
  "data": {
    "paymentId": 1,
    "bookingId": 10,
    "bookingReference": "BK-A1B2C3D4E5",
    "transactionReference": "MOCK-TXN-8F14E45FCEEA",
    "amount": 500.00,
    "currency": "INR",
    "status": "PENDING",
    "availablePaymentOptions": ["MOCK_CARD", "MOCK_UPI", "MOCK_NETBANKING"],
    "notice": "MOCK PAYMENT GATEWAY: For development and demonstration only. No real financial transactions are processed."
  }
}
```

#### `POST /payments/{paymentId}/process` (Authenticated)
Request:
```json
{
  "outcome": "SUCCESS",
  "paymentMethod": "MOCK_UPI"
}
```
(Or to simulate failure: `{"outcome": "FAILED", "paymentMethod": "MOCK_CARD", "failureReason": "Insufficient mock balance"}`.)

Response `200 OK` (on `SUCCESS`):
```json
{
  "success": true,
  "message": "Mock payment succeeded and booking confirmed",
  "data": {
    "paymentId": 1,
    "bookingId": 10,
    "bookingReference": "BK-A1B2C3D4E5",
    "transactionReference": "MOCK-TXN-8F14E45FCEEA",
    "amount": 500.00,
    "currency": "INR",
    "paymentStatus": "SUCCESS",
    "bookingStatus": "CONFIRMED",
    "ticketId": 5,
    "ticketCode": "TKT-9F8E7D6C5B",
    "message": "Mock payment succeeded and booking confirmed"
  }
}
```

#### `GET /payments/{paymentId}` (Authenticated)
Response `200 OK`:
```json
{
  "success": true,
  "data": {
    "paymentId": 1,
    "bookingId": 10,
    "transactionReference": "MOCK-TXN-8F14E45FCEEA",
    "amount": 500.00,
    "currency": "INR",
    "status": "SUCCESS",
    "paymentMethod": "MOCK_UPI",
    "refundStatus": "NONE",
    "createdAt": "2026-12-14T10:04:00Z",
    "updatedAt": "2026-12-14T10:05:00Z"
  }
}
```

---

### TICKETS

#### `GET /tickets/{ticketId}` (Authenticated)
Response `200 OK`: `TicketResponseDTO` containing `ticketCode`, `verificationUrl`, `qrCodeBase64` (PNG base64), movie/theatre/seat details.

#### `GET /tickets/{ticketId}/pdf` (Authenticated)
Response `200 OK`: Binary `application/pdf` attachment (`Content-Disposition: attachment; filename="TKT-....pdf"`).

#### `GET /tickets/verify/{token}` (Public)
Response `200 OK`:
```json
{
  "success": true,
  "message": "Ticket is valid",
  "data": {
    "valid": true,
    "ticketCode": "TKT-9F8E7D6C5B",
    "ticketStatus": "VALID",
    "bookingReference": "BK-A1B2C3D4E5",
    "bookingStatus": "CONFIRMED",
    "movieTitle": "Inception",
    "theatreName": "PVR Icon: Orion Mall",
    "city": "Bengaluru",
    "screenName": "Screen 1 - IMAX",
    "showTime": "2026-12-15T10:00:00Z",
    "seats": ["A1", "A2"],
    "customerName": "Alice Smith",
    "issuedAt": "2026-12-14T10:05:00Z"
  }
}
```
Returns `404` for unknown tokens and `409` (`TICKET_INVALID`) for cancelled or refunded tickets.
