import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  Movie,
  MovieCategoryStatus,
  PaginatedResponse,
} from '../types';

export interface MovieQueryParams {
  status?: MovieCategoryStatus;
  city?: string;
  area?: string;
  genre?: string;
  language?: string;
  page?: number;
  size?: number;
}

function normalizeMovieList(
  payload:
    | Movie[]
    | PaginatedResponse<Movie>
    | ApiEnvelope<Movie[] | PaginatedResponse<Movie>>,
): Movie[] {
  const unwrapped = unwrapData(payload);

  if (Array.isArray(unwrapped)) {
    return unwrapped;
  }

  if (unwrapped && Array.isArray(unwrapped.content)) {
    return unwrapped.content;
  }

  return [];
}

export const movieService = {
  async getMovies(params?: MovieQueryParams): Promise<Movie[]> {
    const response = await api.get<
      Movie[] | PaginatedResponse<Movie> | ApiEnvelope<Movie[] | PaginatedResponse<Movie>>
    >('/movies', { params });

    return normalizeMovieList(response.data);
  },

  async getTrending(city?: string): Promise<Movie[]> {
    const response = await api.get<Movie[] | ApiEnvelope<Movie[]>>('/movies/trending', {
      params: city ? { city } : undefined,
    });

    return normalizeMovieList(response.data);
  },

  async getPopular(city?: string): Promise<Movie[]> {
    const response = await api.get<Movie[] | ApiEnvelope<Movie[]>>('/movies/popular', {
      params: city ? { city } : undefined,
    });

    return normalizeMovieList(response.data);
  },

  async searchMovies(query: string, city?: string): Promise<Movie[]> {
    const trimmed = query.trim();

    if (!trimmed) return [];

    const response = await api.get<Movie[] | ApiEnvelope<Movie[]>>('/movies/search', {
      params: {
        q: trimmed,
        ...(city ? { city } : {}),
      },
    });

    return normalizeMovieList(response.data);
  },

  async getMovieById(movieId: string): Promise<Movie> {
    const response = await api.get<Movie | ApiEnvelope<Movie>>(`/movies/${movieId}`);

    return unwrapData(response.data);
  },
};