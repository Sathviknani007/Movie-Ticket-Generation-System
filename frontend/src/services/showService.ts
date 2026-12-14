import api, { unwrapData } from './api';
import type { ApiEnvelope, PaginatedResponse, Show, ShowSeatLayout } from '../types';

export interface ShowQueryParams {
  movieId?: string;
  theatreId?: string;
  city?: string;
  area?: string;
  date?: string; // YYYY-MM-DD
}

function normalizeShows(
  payload: Show[] | PaginatedResponse<Show> | ApiEnvelope<Show[] | PaginatedResponse<Show>>,
): Show[] {
  const unwrapped = unwrapData(payload);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (unwrapped && Array.isArray(unwrapped.content)) return unwrapped.content;
  return [];
}

export const showService = {
  async getShows(params?: ShowQueryParams): Promise<Show[]> {
    const response = await api.get<
      Show[] | PaginatedResponse<Show> | ApiEnvelope<Show[] | PaginatedResponse<Show>>
    >('/shows', { params });
    return normalizeShows(response.data);
  },

  async getShowById(showId: string): Promise<Show> {
    const response = await api.get<Show | ApiEnvelope<Show>>(`/shows/${showId}`);
    return unwrapData(response.data);
  },

  async getShowSeats(showId: string): Promise<ShowSeatLayout> {
    const response = await api.get<ShowSeatLayout | ApiEnvelope<ShowSeatLayout>>(
      `/shows/${showId}/seats`,
    );
    return unwrapData(response.data);
  },
};
