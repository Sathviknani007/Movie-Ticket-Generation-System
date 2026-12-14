export interface ApiErrorPayload {
  status?: number;
  code?: string;
  errorCode?: string;
  message: string;
  fieldErrors?: Record<string, string>;
  timestamp?: string;
  path?: string;
}

export interface ApiEnvelope<T> {
  success?: boolean;
  message?: string;
  data: T;
  timestamp?: string;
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
  role?: string;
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
  email?: string;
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
  status?: MovieCategoryStatus | string;
  cast?: CastMember[];
}

export interface Screen {
  id: string;
  name: string;
  format?: string;
  soundSystem?: string;
  totalSeats?: number;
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
  status?: 'ACTIVE' | 'SCHEDULED' | 'HOUSEFULL' | 'CANCELLED' | 'COMPLETED';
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
  | 'PENDING'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'FAILED';

export type PaymentStatus =
  | 'PENDING'
  | 'SUCCESS'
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
  refundStatus?: string;
  ticketId?: string;
  ticketCode?: string;
  cancellable?: boolean;
  cancellationDeadline?: string;
  expiresAt?: string;
  createdAt: string;
}

export type MockPaymentMethod = 'MOCK_UPI' | 'MOCK_CARD' | 'MOCK_NETBANKING';
export type MockPaymentOutcome = 'SUCCESS' | 'FAILED';

export interface InitiatePaymentRequest {
  bookingId: string;
}

export interface InitiatePaymentResponse {
  paymentId: string;
  bookingId: string;
  bookingReference?: string;
  transactionReference: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  availablePaymentOptions: MockPaymentMethod[];
  notice?: string;
}

export interface ProcessPaymentRequest {
  outcome: MockPaymentOutcome;
  paymentMethod: MockPaymentMethod;
  failureReason?: string;
}

export interface ProcessPaymentResponse {
  paymentId: string;
  bookingId: string;
  bookingReference?: string;
  transactionReference: string;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  bookingStatus: BookingStatus;
  ticketId?: string;
  ticketCode?: string;
  message?: string;
}

export interface PaymentDetailsResponse {
  paymentId: string;
  bookingId: string;
  transactionReference: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod?: MockPaymentMethod;
  refundStatus?: string;
  createdAt?: string;
  updatedAt?: string;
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
  bookingStatus: BookingStatus | string;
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
