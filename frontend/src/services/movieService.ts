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

interface BackendMovieDTO {
  id?: string | number;
  movieId?: string | number;
  tmdbId?: number;
  title: string;
  tagline?: string;
  overview?: string;
  posterUrl?: string;
  backdropUrl?: string;
  genres?: string[];
  rating?: number;
  voteCount?: number;
  certification?: string;
  releaseDate?: string;
  runtimeMinutes?: number;
  language?: string;
  languages?: string[];
  spokenLanguages?: string[];
  formats?: string[];
  status?: string;
}

interface BackendMoviePageDTO {
  page?: number;
  totalPages?: number;
  totalResults?: number;
  movies?: BackendMovieDTO[];
  content?: BackendMovieDTO[];
}

function mapMovie(raw: BackendMovieDTO): Movie {
  return {
    id: String(raw.id ?? raw.movieId ?? ''),
    tmdbId: raw.tmdbId ?? (typeof raw.movieId === 'number' ? raw.movieId : undefined),
    title: raw.title,
    tagline: raw.tagline,
    overview: raw.overview || '',
    posterUrl: raw.posterUrl || '',
    backdropUrl: raw.backdropUrl,
    genres: Array.isArray(raw.genres) ? raw.genres : [],
    rating: raw.rating,
    voteCount: raw.voteCount,
    certification: raw.certification,
    releaseDate: raw.releaseDate || '',
    runtimeMinutes: raw.runtimeMinutes,
    language: raw.language,
    languages: raw.languages ?? raw.spokenLanguages,
    formats: raw.formats,
    status: raw.status,
  };
}

function normalizeMovieList(
  payload:
    | BackendMovieDTO[]
    | BackendMoviePageDTO
    | PaginatedResponse<BackendMovieDTO>
    | ApiEnvelope<BackendMovieDTO[] | BackendMoviePageDTO | PaginatedResponse<BackendMovieDTO>>,
): Movie[] {
  const unwrapped = unwrapData(payload);
  if (Array.isArray(unwrapped)) {
    return unwrapped.map(mapMovie);
  }
  if (unwrapped && 'movies' in unwrapped && Array.isArray(unwrapped.movies)) {
    return unwrapped.movies.map(mapMovie);
  }
  if (unwrapped && 'content' in unwrapped && Array.isArray(unwrapped.content)) {
    return unwrapped.content.map(mapMovie);
  }
  return [];
}

export const movieService = {
  async getMovies(params?: MovieQueryParams): Promise<Movie[]> {
    const response = await api.get('/movies', {
      params: params?.page ? { page: params.page } : undefined,
    });
    return normalizeMovieList(response.data);
  },

  async getTrending(_city?: string): Promise<Movie[]> {
    const response = await api.get('/movies/trending');
    return normalizeMovieList(response.data);
  },

  async getPopular(_city?: string): Promise<Movie[]> {
    const response = await api.get('/movies/popular');
    return normalizeMovieList(response.data);
  },

  async searchMovies(query: string, _city?: string): Promise<Movie[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const response = await api.get('/movies/search', {
      params: {
        query: trimmed,
      },
    });
    return normalizeMovieList(response.data);
  },

  async getMovieById(movieId: string): Promise<Movie> {
    const response = await api.get<BackendMovieDTO | ApiEnvelope<BackendMovieDTO>>(
      `/movies/${movieId}`,
    );
    return mapMovie(unwrapData(response.data));
  },
};
