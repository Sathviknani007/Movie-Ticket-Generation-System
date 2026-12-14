import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  CityLocationOption,
  PaginatedResponse,
  Screen,
  Theatre,
} from '../types';

export interface TheatreQueryParams {
  city?: string;
  area?: string;
  movieId?: string;
  page?: number;
  size?: number;
}

interface BackendScreenDTO {
  id?: string | number;
  screenId?: string | number;
  name: string;
  format?: string;
  soundSystem?: string;
  totalSeats?: number;
}

interface BackendTheatreDTO {
  id?: string | number;
  theatreId?: string | number;
  name: string;
  address: string;
  city: string;
  area?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
  facilities?: string[];
  screenCount?: number;
  screens?: BackendScreenDTO[];
}

function mapScreen(raw: BackendScreenDTO): Screen {
  return {
    id: String(raw.id ?? raw.screenId ?? ''),
    name: raw.name,
    format: raw.format,
    soundSystem: raw.soundSystem,
    totalSeats: raw.totalSeats,
  };
}

function mapTheatre(raw: BackendTheatreDTO): Theatre {
  const screens = Array.isArray(raw.screens) ? raw.screens.map(mapScreen) : undefined;
  return {
    id: String(raw.id ?? raw.theatreId ?? ''),
    name: raw.name,
    address: raw.address,
    city: raw.city,
    area: raw.area ?? '',
    postalCode: raw.postalCode,
    latitude: raw.latitude,
    longitude: raw.longitude,
    distanceKm: raw.distanceKm,
    facilities: raw.facilities,
    screenCount: raw.screenCount ?? screens?.length,
    screens,
  };
}

function normalizeTheatreList(
  payload:
    | BackendTheatreDTO[]
    | PaginatedResponse<BackendTheatreDTO>
    | ApiEnvelope<BackendTheatreDTO[] | PaginatedResponse<BackendTheatreDTO>>,
): Theatre[] {
  const unwrapped = unwrapData(payload);
  if (Array.isArray(unwrapped)) return unwrapped.map(mapTheatre);
  if (unwrapped && Array.isArray(unwrapped.content)) return unwrapped.content.map(mapTheatre);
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
    const response = await api.get('/theatres', {
      params: params?.city ? { city: params.city } : undefined,
    });
    const list = normalizeTheatreList(response.data);
    if (params?.area) {
      const target = params.area.trim().toLowerCase();
      return list.filter((t) => !t.area || t.area.toLowerCase() === target);
    }
    return list;
  },

  async getTheatreById(theatreId: string): Promise<Theatre> {
    const response = await api.get<BackendTheatreDTO | ApiEnvelope<BackendTheatreDTO>>(
      `/theatres/${theatreId}`,
    );
    return mapTheatre(unwrapData(response.data));
  },

  async getLocations(): Promise<CityLocationOption[]> {
    const theatres = await this.getTheatres();
    return deriveLocationsFromTheatres(theatres);
  },
};
