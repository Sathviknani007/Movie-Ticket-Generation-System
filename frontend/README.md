# CineVault — Movie Ticket Generation System (Frontend)

Customer-facing React + TypeScript frontend for the **Movie Ticket Generation System**, built to integrate with the Java Spring Boot REST API (`/api/v1`).

---

## Tech Stack

- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS (cinema-inspired dark theme)
- **Routing:** React Router DOM v6
- **HTTP Client:** Axios (`withCredentials: true` for HttpOnly cookie JWT + CSRF support)
- **Forms & Validation:** React Hook Form + Zod
- **Icons & Maps:** Lucide React + Leaflet (OpenStreetMap tiles for theatre coordinates)
- **Payments:** Razorpay Standard Web Checkout (Test Mode / server-verified)
- **Testing:** Vitest + React Testing Library + jsdom

---

## Getting Started

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` (or `.env`) and configure the Spring Boot API URL:

```bash
cp .env.example .env.local
```

Required variables:

```env
VITE_API_URL=http://localhost:8080/api/v1
```

> **Security Note:** Never store Razorpay Key Secret, TMDB API keys, or secrets in `VITE_*` variables. All `VITE_*` variables are exposed to the browser bundle.

### 3. Run Development Server

```bash
npm run dev
```

Vite runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080` during local development if needed.

### 4. Run Tests & Production Build

```bash
# Run unit and component tests
npm test

# Type-check and build production bundle
npm run build
```

---

## Implemented Routes

### Public Routes
- `/login` — Customer login
- `/register` — Customer registration
- `/verify/:token` — Public QR ticket verification page (`GET /api/v1/tickets/verify/{token}`)

### Protected Customer Routes
- `/` — Movie discovery (Hero, Search, Location selector, Trending, Now Showing, Popular, Upcoming)
- `/movies/:movieId` — Movie details, date selector, theatre-grouped showtimes
- `/theatres` — City/area theatre discovery + OpenStreetMap map (when coordinates exist)
- `/shows` — Live showtime browser
- `/shows/:showId/seats` — Interactive auditorium seat map & dynamic pricing
- `/checkout` — Order summary, reservation countdown, Razorpay Standard Web Checkout & server verification
- `/booking/confirmation/:bookingId` — Server-verified booking confirmation
- `/bookings` — Booking history (Upcoming, Past, Cancelled) & cancellation modal
- `/bookings/:bookingId` — Detailed booking breakdown
- `/tickets/:ticketId` — Digital ticket pass with backend QR code & PDF download
- `/profile` — Customer profile management & logout

---

## Backend Integration & API Contract

At the time of frontend implementation, `backend/docs/api-contract.md` was not present in the repository. All assumed request parameters and response payloads are documented in:

- [`docs/API_ASSUMPTIONS.md`](./docs/API_ASSUMPTIONS.md)

### Spring Boot Requirements Summary
1. **CORS:** Allow `http://localhost:5173` with `allowCredentials = true`.
2. **Cookies:** Set JWT in an `HttpOnly` cookie (`SameSite=Lax` for local HTTP development, `Secure; SameSite=None` for cross-origin HTTPS).
3. **CSRF:** Expose `XSRF-TOKEN` cookie if CSRF protection is enabled so Axios sends `X-XSRF-TOKEN`.
4. **Razorpay:** Backend creates orders (`POST /api/v1/payments/orders`) and verifies signatures (`POST /api/v1/payments/verify`). The frontend never marks a booking confirmed without backend verification.
