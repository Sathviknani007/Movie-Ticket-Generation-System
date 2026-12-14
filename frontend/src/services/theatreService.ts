import axios from 'axios';
import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  CityLocationOption,
  PaginatedResponse,
  Theatre,
} from '../types';

export interface TheatreQueryParams {
  city?: string;
  area?: string;
  movieId?: string;
  page?: number;
  size?: number;
}

function normalizeTheatreList(
  payload:
    | Theatre[]
    | PaginatedResponse<Theatre>
    | ApiEnvelope<Theatre[] | PaginatedResponse<Theatre>>,
): Theatre[] {
  const unwrapped = unwrapData(payload);
  if (Array.isArray(unwrapped)) return unwrapped;
  if (unwrapped && Array.isArray(unwrapped.content)) return unwrapped.content;
  return [];
}

function deriveLocationsFromTheatres(theatres: Theatre[]): CityLocationOption[] {
  const cityMap = new Map<string, Set<string>>();
  for (const theatre of theatres) {
    if (!theatre.city) continue;
    const areas = cityMap.get(theatre.city) ?? new Set<string>();
    if (theatre.area) {
      areas.add(theatre.area);
    }
    cityMap.set(theatre.city, areas);
  }
  return Array.from(cityMap.entries())
    .map(([city, areas]) => ({
      city,
      areas: Array.from(areas).sort(),
    }))
    .sort((a, b) => a.city.localeCompare(b.city));
}

export const theatreService = {
  async getTheatres(params?: TheatreQueryParams): Promise<Theatre[]> {
    const response = await api.get<
      | Theatre[]
      | PaginatedResponse<Theatre>
      | ApiEnvelope<Theatre[] | PaginatedResponse<Theatre>>
    >('/theatres', { params });
    return normalizeTheatreList(response.data);
  },

  async getTheatreById(theatreId: string): Promise<Theatre> {
    const response = await api.get<Theatre | ApiEnvelope<Theatre>>(`/theatres/${theatreId}`);
    return unwrapData(response.data);
  },

  async getLocations(): Promise<CityLocationOption[]> {
    try {
      const response = await api.get<
        CityLocationOption[] | ApiEnvelope<CityLocationOption[]>
      >('/theatres/locations');
      const data = unwrapData(response.data);
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (error) {
      // Fall back to deriving locations from GET /theatres only if /locations is not exposed
      if (!axios.isAxiosError(error) || (error.response?.status !== 404 && error.response?.status !== 405)) {
        throw error;
      }
    }

    const theatres = await this.getTheatres();
    return deriveLocationsFromTheatres(theatres);
  },
};
