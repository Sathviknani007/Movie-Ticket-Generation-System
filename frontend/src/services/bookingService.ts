import api, { unwrapData } from './api';
import { extractLocalDate } from './showService';
import type {
  ApiEnvelope,
  BookedSeatItem,
  Booking,
  BookingStatus,
  CreateBookingRequest,
  PaginatedResponse,
  PaymentStatus,
} from '../types';

export interface MyBookingsParams {
  page?: number;
  size?: number;
  status?: string;
}

export interface MyBookingsResult {
  items: Booking[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface BackendBookingSeatDTO {
  seatId?: string | number;
  showSeatId?: string | number;
  seatNumber?: string;
  seatCode?: string;
  category?: string;
  price: number;
}

interface BackendBookingDTO {
  id?: string | number;
  bookingId?: string | number;
  bookingReference?: string;
  customerId?: string | number;
  showId: string | number;
  movieId?: string | number;
  tmdbMovieId?: string | number;
  movieTitle: string;
  moviePosterUrl?: string;
  posterUrl?: string;
  language?: string;
  format?: string;
  theatreId?: string | number;
  theatreName: string;
  theatreAddress?: string;
  city?: string;
  screenName: string;
  showDate?: string;
  startTime?: string;
  showTime?: string;
  seats: BackendBookingSeatDTO[];
  subtotalAmount?: number;
  convenienceFee?: number;
  taxAmount?: number;
  totalAmount: number;
  currency?: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  refundStatus?: string;
  ticketId?: string | number;
  ticketCode?: string;
  cancellable?: boolean;
  cancellationDeadline?: string;
  expiresAt?: string;
  createdAt: string;
}

function mapBookingSeat(raw: BackendBookingSeatDTO): BookedSeatItem {
  return {
    seatId: String(raw.showSeatId ?? raw.seatId ?? ''),
    seatNumber: raw.seatCode ?? raw.seatNumber ?? '',
    category: raw.category ?? 'Standard',
    price: Number(raw.price ?? 0),
  };
}

function mapBooking(raw: BackendBookingDTO): Booking {
  const rawTime = raw.startTime ?? raw.showTime ?? '';
  const total = Number(raw.totalAmount ?? 0);
  const seats = Array.isArray(raw.seats) ? raw.seats.map(mapBookingSeat) : [];
  const computedSubtotal =
    raw.subtotalAmount ??
    (seats.length > 0 ? seats.reduce((sum, s) => sum + s.price, 0) : total);

  return {
    id: String(raw.id ?? raw.bookingId ?? ''),
    bookingReference: raw.bookingReference,
    customerId: raw.customerId !== undefined ? String(raw.customerId) : undefined,
    showId: String(raw.showId),
    movieId: String(raw.movieId ?? raw.tmdbMovieId ?? ''),
    movieTitle: raw.movieTitle,
    moviePosterUrl: raw.moviePosterUrl ?? raw.posterUrl,
    language: raw.language,
    format: raw.format,
    theatreId: raw.theatreId !== undefined ? String(raw.theatreId) : '',
    theatreName: raw.theatreName,
    theatreAddress: raw.theatreAddress ?? raw.city,
    screenName: raw.screenName,
    showDate: raw.showDate ?? extractLocalDate(rawTime),
    startTime: rawTime,
    seats,
    subtotalAmount: computedSubtotal,
    convenienceFee: Number(raw.convenienceFee ?? 0),
    taxAmount: Number(raw.taxAmount ?? 0),
    totalAmount: total,
    currency: raw.currency ?? 'INR',
    status: raw.status,
    paymentStatus: raw.paymentStatus,
    refundStatus: raw.refundStatus,
    ticketId: raw.ticketId !== undefined && raw.ticketId !== null ? String(raw.ticketId) : undefined,
    ticketCode: raw.ticketCode,
    cancellable: raw.cancellable ?? raw.status === 'CONFIRMED',
    cancellationDeadline: raw.cancellationDeadline,
    expiresAt: raw.expiresAt,
    createdAt: raw.createdAt,
  };
}

export const bookingService = {
  async createBooking(payload: CreateBookingRequest): Promise<Booking> {
    const numericShowId = Number(payload.showId);
    const request = {
      showId: Number.isNaN(numericShowId) ? payload.showId : numericShowId,
      showSeatIds: payload.seatIds.map((id) => {
        const num = Number(id);
        return Number.isNaN(num) ? id : num;
      }),
    };
    const response = await api.post<BackendBookingDTO | ApiEnvelope<BackendBookingDTO>>(
      '/bookings',
      request,
    );
    return mapBooking(unwrapData(response.data));
  },

  async getMyBookings(params?: MyBookingsParams): Promise<MyBookingsResult> {
    const response = await api.get<
      | BackendBookingDTO[]
      | PaginatedResponse<BackendBookingDTO>
      | ApiEnvelope<BackendBookingDTO[] | PaginatedResponse<BackendBookingDTO>>
    >('/bookings/my', { params });

    const unwrapped = unwrapData(response.data);
    if (Array.isArray(unwrapped)) {
      const mapped = unwrapped.map(mapBooking);
      return {
        items: mapped,
        page: 0,
        size: mapped.length,
        totalElements: mapped.length,
        totalPages: 1,
        last: true,
      };
    }

    const mapped = (unwrapped.content ?? []).map(mapBooking);
    return {
      items: mapped,
      page: unwrapped.page ?? 0,
      size: unwrapped.size ?? 10,
      totalElements: unwrapped.totalElements ?? mapped.length,
      totalPages: unwrapped.totalPages ?? 1,
      last: unwrapped.last ?? true,
    };
  },

  async getBookingById(bookingId: string): Promise<Booking> {
    const response = await api.get<BackendBookingDTO | ApiEnvelope<BackendBookingDTO>>(
      `/bookings/${bookingId}`,
    );
    return mapBooking(unwrapData(response.data));
  },

  async cancelBooking(bookingId: string, reason?: string): Promise<Booking> {
    const response = await api.post<BackendBookingDTO | ApiEnvelope<BackendBookingDTO>>(
      `/bookings/${bookingId}/cancel`,
      reason ? { reason } : {},
    );
    return mapBooking(unwrapData(response.data));
  },
};
