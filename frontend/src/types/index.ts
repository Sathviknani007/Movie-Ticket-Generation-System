export interface ApiErrorPayload {
  status?: number;
  code?: string;
  message: string;
  fieldErrors?: Record<string, string>;
  timestamp?: string;
  path?: string;
}

export interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last?: boolean;
}

export interface Customer {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  preferredCity?: string;
  preferredArea?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  email: string;
  phone?: string;
  preferredCity?: string;
  preferredArea?: string;
}

export interface LocationSelection {
  city: string;
  area?: string;
}

export interface CityLocationOption {
  city: string;
  areas: string[];
}

export type MovieCategoryStatus = 'NOW_SHOWING' | 'UPCOMING' | 'ENDED';

export interface CastMember {
  id?: string;
  name: string;
  role?: string;
  character?: string;
  profileUrl?: string;
}

export interface Movie {
  id: string;
  tmdbId?: number;
  title: string;
  tagline?: string;
  overview: string;
  posterUrl: string;
  backdropUrl?: string;
  genres: string[];
  rating?: number;
  voteCount?: number;
  certification?: string;
  releaseDate: string;
  runtimeMinutes?: number;
  language?: string;
  languages?: string[];
  formats?: string[];
  status?: MovieCategoryStatus;
  cast?: CastMember[];
}

export interface Theatre {
  id: string;
  name: string;
  address: string;
  city: string;
  area: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
  facilities?: string[];
  screenCount?: number;
  screens?: Screen[];
}

export interface Screen {
  id: string;
  name: string;
  format?: string;
  soundSystem?: string;
  totalSeats?: number;
}

export interface Show {
  id: string;
  movieId: string;
  movieTitle?: string;
  moviePosterUrl?: string;
  theatreId: string;
  theatreName: string;
  theatreAddress?: string;
  theatreCity?: string;
  theatreArea?: string;
  theatreDistanceKm?: number;
  theatreFacilities?: string[];
  screenId?: string;
  screenName: string;
  format?: string;
  language?: string;
  showDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm or ISO
  endTime?: string;
  basePrice?: number;
  minPrice?: number;
  maxPrice?: number;
  currency?: string;
  availableSeatsCount?: number;
  status?: 'SCHEDULED' | 'HOUSEFULL' | 'CANCELLED' | 'COMPLETED';
}

export type SeatStatus = 'AVAILABLE' | 'SELECTED' | 'BOOKED' | 'RESERVED' | 'BLOCKED';

export interface Seat {
  id: string;
  seatNumber: string;
  rowLabel: string;
  columnNumber: number;
  category: string;
  price: number;
  status: SeatStatus;
  isAisleGapAfter?: boolean;
}

export interface SeatCategorySummary {
  name: string;
  price: number;
  color?: string;
}

export interface ShowSeatLayout {
  showId: string;
  movieId: string;
  movieTitle: string;
  moviePosterUrl?: string;
  language?: string;
  format?: string;
  theatreId: string;
  theatreName: string;
  theatreAddress?: string;
  screenName: string;
  showDate: string;
  startTime: string;
  currency: string;
  maxSeatsPerBooking: number;
  reservationTtlSeconds?: number;
  categories: SeatCategorySummary[];
  seats: Seat[];
}

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'FAILED';

export type PaymentStatus =
  | 'PENDING'
  | 'CAPTURED'
  | 'FAILED'
  | 'REFUND_INITIATED'
  | 'REFUNDED';

export interface BookedSeatItem {
  seatId: string;
  seatNumber: string;
  category: string;
  price: number;
}

export interface CreateBookingRequest {
  showId: string;
  seatIds: string[];
}

export interface Booking {
  id: string;
  bookingReference?: string;
  customerId?: string;
  showId: string;
  movieId: string;
  movieTitle: string;
  moviePosterUrl?: string;
  language?: string;
  format?: string;
  theatreId: string;
  theatreName: string;
  theatreAddress?: string;
  screenName: string;
  showDate: string;
  startTime: string;
  seats: BookedSeatItem[];
  subtotalAmount: number;
  convenienceFee: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  ticketId?: string;
  cancellable?: boolean;
  cancellationDeadline?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface CreatePaymentOrderRequest {
  bookingId: string;
}

export interface PaymentOrderResponse {
  orderId?: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number; // in smallest unit (paise) or major unit as specified by backend
  amountInPaise?: number;
  currency: string;
  bookingId: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export interface VerifyPaymentRequest {
  bookingId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface VerifyPaymentResponse {
  verified: boolean;
  bookingId: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  ticketId?: string;
  message?: string;
}

export interface Ticket {
  id: string;
  ticketCode: string;
  bookingId: string;
  bookingReference?: string;
  movieTitle: string;
  moviePosterUrl?: string;
  certification?: string;
  language?: string;
  format?: string;
  theatreName: string;
  theatreAddress: string;
  screenName: string;
  showDate: string;
  startTime: string;
  seatNumbers: string[];
  amountPaid: number;
  currency: string;
  bookingStatus: BookingStatus;
  paymentStatus?: PaymentStatus;
  qrCodeImageBase64?: string;
  qrCodeUrl?: string;
  verificationToken?: string;
  verificationUrl?: string;
  issuedAt: string;
}

export type TicketVerificationState =
  | 'VALID'
  | 'INVALID'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'EXPIRED'
  | 'USED';

export interface TicketVerificationResult {
  valid: boolean;
  status: TicketVerificationState;
  message: string;
  verifiedAt?: string;
  ticket?: Partial<Ticket>;
}
