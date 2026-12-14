# Frontend API Assumptions & Contract Notes

> **Status:** `backend/docs/api-contract.md` was not present in the repository at implementation time. All endpoints, request parameters, and response shapes below align with the Master Implementation Prompt and standard Spring Boot REST conventions. Any backend contract differences discovered during integration should be reconciled either on the backend or in the corresponding `src/services/*.ts` adapter without modifying UI components.

---

## 1. Global Conventions

- **Base URL:** `VITE_API_URL` (defaults to `http://localhost:8080/api/v1`)
- **Authentication:** JWT stored in an `HttpOnly` cookie set by the backend. Axios sends `withCredentials: true` on all requests and does not read/store JWTs in `localStorage` or `sessionStorage`.
- **CSRF Protection:** Configured with `xsrfCookieName: "XSRF-TOKEN"` and `xsrfHeaderName: "X-XSRF-TOKEN"`. If Spring Security uses `CookieCsrfTokenRepository.withHttpOnlyFalse()`, Axios automatically forwards the token on state-changing requests (`POST`, `PUT`, `DELETE`).
- **Response Envelope Support:** `unwrapData()` accepts either direct JSON payloads (`T`) or wrapped Spring Boot payloads (`{ success: boolean, message?: string, data: T }`).
- **Error Shape:**
  ```json
  {
    "status": 400,
    "code": "VALIDATION_ERROR",
    "message": "Human readable error message",
    "fieldErrors": {
      "email": "Must be a valid email address"
    }
  }
  ```

---

## 2. Authentication Endpoints

### `POST /auth/register`
- **Request:** `{ "fullName": "string", "email": "string", "password": "string" }`
- **Response (`201` / `200`):** `Customer` object (`{ id, fullName, email, phone?, preferredCity?, preferredArea? }`) and sets `HttpOnly` JWT cookie.

### `POST /auth/login`
- **Request:** `{ "email": "string", "password": "string" }`
- **Response (`200`):** `Customer` object and sets `HttpOnly` JWT cookie.

### `POST /auth/logout`
- **Request:** empty body
- **Response (`200` / `204`):** Clears `HttpOnly` JWT cookie.

### `GET /auth/me`
- **Response (`200`):** `Customer` object for the currently authenticated cookie session.
- **Response (`401`):** Returned when unauthenticated or session expired.

---

## 3. Customer Profile Endpoints

### `GET /customers/me`
- **Response (`200`):** `Customer`

### `PUT /customers/me`
- **Request:** `{ "fullName": "string", "email": "string", "phone"?: "string", "preferredCity"?: "string", "preferredArea"?: "string" }`
- **Response (`200`):** Updated `Customer`

---

## 4. Movie Endpoints

### `GET /movies`
- **Query Params:** `status` (`NOW_SHOWING` | `UPCOMING`), `city`, `area`, `genre`, `language`, `page`, `size`
- **Response (`200`):** `Movie[]` or `PaginatedResponse<Movie>`

### `GET /movies/trending`
- **Query Params:** `city?`
- **Response (`200`):** `Movie[]`

### `GET /movies/popular`
- **Query Params:** `city?`
- **Response (`200`):** `Movie[]`

### `GET /movies/search`
- **Query Params:** `q` (search query string), `city?`
- **Response (`200`):** `Movie[]`

### `GET /movies/{movieId}`
- **Response (`200`):** `Movie` (including `cast`, `runtimeMinutes`, `genres`, `language`, `backdropUrl`, `posterUrl`, `rating`, `releaseDate`, `overview`)

---

## 5. Theatre & Location Endpoints

### `GET /theatres/locations`
- **Response (`200`):** `Array<{ city: string, areas: string[] }>`
- **Frontend Fallback:** If this endpoint returns `404`, `theatreService.getLocations()` derives unique cities and areas from `GET /theatres`.

### `GET /theatres`
- **Query Params:** `city?`, `area?`, `movieId?`, `page?`, `size?`
- **Response (`200`):** `Theatre[]` or `PaginatedResponse<Theatre>`
- **Expected `Theatre` fields:** `id, name, address, city, area, latitude?, longitude?, distanceKm?, facilities?, screenCount?, screens?`

### `GET /theatres/{theatreId}`
- **Response (`200`):** `Theatre`

---

## 6. Show & Seat Endpoints

### `GET /shows`
- **Query Params:** `movieId?`, `theatreId?`, `city?`, `area?`, `date?` (`YYYY-MM-DD`)
- **Response (`200`):** `Show[]`

### `GET /shows/{showId}/seats`
- **Response (`200`):** `ShowSeatLayout`:
  ```json
  {
    "showId": "string",
    "movieId": "string",
    "movieTitle": "string",
    "theatreId": "string",
    "theatreName": "string",
    "screenName": "string",
    "showDate": "YYYY-MM-DD",
    "startTime": "19:30",
    "currency": "INR",
    "maxSeatsPerBooking": 6,
    "reservationTtlSeconds": 600,
    "categories": [{ "name": "Gold", "price": 250 }],
    "seats": [
      {
        "id": "seat-1",
        "seatNumber": "A1",
        "rowLabel": "A",
        "columnNumber": 1,
        "category": "Silver",
        "price": 200,
        "status": "AVAILABLE"
      }
    ]
  }
  ```

---

## 7. Booking Endpoints

### `POST /bookings`
- **Request:** `{ "showId": "string", "seatIds": ["string"] }`
- **Response (`201` / `200`):** `Booking` (with `status: "PENDING_PAYMENT"`, `subtotalAmount`, `convenienceFee`, `taxAmount`, `totalAmount`, `expiresAt`, `seats[]`)
- **Conflict (`409`):** Returned if any requested seat was already booked or reserved.

### `GET /bookings/my`
- **Query Params:** `page?`, `size?`, `status?`
- **Response (`200`):** `Booking[]` or `PaginatedResponse<Booking>`

### `GET /bookings/{bookingId}`
- **Response (`200`):** `Booking`

### `POST /bookings/{bookingId}/cancel`
- **Request:** `{ "reason"?: "string" }`
- **Response (`200`):** Updated `Booking` (`status: "CANCELLED"`, `paymentStatus: "REFUND_INITIATED" | "REFUNDED"`)

---

## 8. Payment Endpoints (Razorpay)

### `POST /payments/orders`
- **Request:** `{ "bookingId": "string" }`
- **Response (`200` / `201`):**
  ```json
  {
    "razorpayOrderId": "order_xxx",
    "razorpayKeyId": "rzp_test_xxx",
    "amount": 65000,
    "currency": "INR",
    "bookingId": "bkg-123",
    "description": "Movie Ticket Booking",
    "prefill": {
      "name": "Customer Name",
      "email": "customer@example.com"
    }
  }
  ```
  > Note: Razorpay Checkout expects `amount` in paise (smallest currency unit). If the backend returns `amountInPaise`, the frontend prefers `amountInPaise`; otherwise it uses `amount` as returned by the backend (if `amount` is already in paise, e.g. `65000` for ₹650).

### `POST /payments/verify`
- **Request:**
  ```json
  {
    "bookingId": "string",
    "razorpayOrderId": "string",
    "razorpayPaymentId": "string",
    "razorpaySignature": "string"
  }
  ```
- **Response (`200`):**
  ```json
  {
    "verified": true,
    "bookingId": "string",
    "bookingStatus": "CONFIRMED",
    "paymentStatus": "CAPTURED",
    "ticketId": "string"
  }
  ```

---

## 9. Ticket & Verification Endpoints

### `GET /tickets/{ticketId}`
- **Response (`200`):** `Ticket` (contains `qrCodeImageBase64` data URI or raw base64, or `qrCodeUrl`, plus `verificationToken` / `verificationUrl`)

### `GET /tickets/{ticketId}/pdf`
- **Response (`200`):** Binary `application/pdf` stream (`responseType: "blob"`).

### `GET /tickets/verify/{token}` (Public)
- **Response (`200`):** `TicketVerificationResult`:
  ```json
  {
    "valid": true,
    "status": "VALID",
    "message": "Ticket is valid for entry.",
    "verifiedAt": "2026-12-14T10:30:00Z",
    "ticket": {
      "ticketCode": "CV-94821",
      "movieTitle": "Movie Title",
      "theatreName": "PVR Forum",
      "screenName": "Screen 2",
      "showDate": "2026-12-15",
      "startTime": "19:30",
      "seatNumbers": ["A5", "A6"],
      "bookingStatus": "CONFIRMED"
    }
  }
  ```
