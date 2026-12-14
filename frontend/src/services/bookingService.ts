import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  Booking,
  CreateBookingRequest,
  PaginatedResponse,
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

export const bookingService = {
  async createBooking(payload: CreateBookingRequest): Promise<Booking> {
    const response = await api.post<Booking | ApiEnvelope<Booking>>('/bookings', payload);
    return unwrapData(response.data);
  },

  async getMyBookings(params?: MyBookingsParams): Promise<MyBookingsResult> {
    const response = await api.get<
      | Booking[]
      | PaginatedResponse<Booking>
      | ApiEnvelope<Booking[] | PaginatedResponse<Booking>>
    >('/bookings/my', { params });

    const unwrapped = unwrapData(response.data);
    if (Array.isArray(unwrapped)) {
      return {
        items: unwrapped,
        page: 0,
        size: unwrapped.length,
        totalElements: unwrapped.length,
        totalPages: 1,
        last: true,
      };
    }

    return {
      items: unwrapped.content ?? [],
      page: unwrapped.page ?? 0,
      size: unwrapped.size ?? 10,
      totalElements: unwrapped.totalElements ?? unwrapped.content?.length ?? 0,
      totalPages: unwrapped.totalPages ?? 1,
      last: unwrapped.last ?? true,
    };
  },

  async getBookingById(bookingId: string): Promise<Booking> {
    const response = await api.get<Booking | ApiEnvelope<Booking>>(`/bookings/${bookingId}`);
    return unwrapData(response.data);
  },

  async cancelBooking(bookingId: string, reason?: string): Promise<Booking> {
    const response = await api.post<Booking | ApiEnvelope<Booking>>(
      `/bookings/${bookingId}/cancel`,
      reason ? { reason } : {},
    );
    return unwrapData(response.data);
  },
};
