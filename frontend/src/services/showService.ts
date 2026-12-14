
import api, { unwrapData } from './api';
import type {
  ApiEnvelope,
  PaginatedResponse,
  Seat,
  SeatCategorySummary,
  SeatStatus,
  Show,
  ShowSeatLayout,
} from '../types';

export interface ShowQueryParams {
  movieId?: string;
  theatreId?: string;
  city?: string;
  area?: string;
  date?: string;
}

interface BackendShowSummaryDTO {
  id?: string | number;
  showId?: string | number;
  movieId?: string | number;
  tmdbMovieId?: string | number;
  movieTitle?: string;
  moviePosterUrl?: string;
  posterUrl?: string;
  language?: string;
  showDate?: string;
  startTime?: string;
  showTime?: string;
  endTime?: string;
  basePrice?: number;
  minPrice?: number;
  maxPrice?: number;
  currency?: string;
  status?: Show['status'];
  theatreId?: string | number;
  theatreName: string;
  theatreAddress?: string;
  theatreCity?: string;
  city?: string;
  theatreArea?: string;
  theatreDistanceKm?: number;
  theatreFacilities?: string[];
  screenId?: string | number;
  screenName: string;
  format?: string;
  availableSeats?: number;
  availableSeatsCount?: number;
}

interface BackendShowSeatDTO {
  id?: string | number;
  showSeatId?: string | number;
  seatId?: string | number;
  seatRow?: string;
  rowLabel?: string;
  seatNumber?: string | number;
  seatCode?: string;
  seatType?: string;
  category?: string;
  columnNumber?: number;
  price: number;
  status: string;
  isAisleGapAfter?: boolean;
}

interface BackendShowSeatsLayoutDTO {
  showId: string | number;
  movieId?: string | number;
  movieTitle: string;
  moviePosterUrl?: string;
  language?: string;
  format?: string;
  theatreId?: string | number;
  theatreName: string;
  theatreAddress?: string;
  screenName: string;
  showDate?: string;
  startTime?: string;
  showTime?: string;
  currency?: string;
  maxSeatsPerBooking?: number;
  reservationTtlSeconds?: number;
  categories?: SeatCategorySummary[];
  seats: BackendShowSeatDTO[];
}

export function extractLocalDate(isoOrDate?: string): string {
  if (!isoOrDate) return '';

  if (!isoOrDate.includes('T')) {
    return isoOrDate;
  }

  const date = new Date(isoOrDate);

  if (Number.isNaN(date.getTime())) {
    return isoOrDate.slice(0, 10);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function mapShow(raw: BackendShowSummaryDTO): Show {
  const rawTime = raw.startTime ?? raw.showTime ?? '';

  return {
    id: String(raw.id ?? raw.showId ?? ''),
    movieId: String(raw.movieId ?? raw.tmdbMovieId ?? ''),
    movieTitle: raw.movieTitle,
    moviePosterUrl: raw.moviePosterUrl ?? raw.posterUrl,
    theatreId: String(raw.theatreId ?? ''),
    theatreName: raw.theatreName,
    theatreAddress: raw.theatreAddress,
    theatreCity: raw.theatreCity ?? raw.city,
    theatreArea: raw.theatreArea,
    theatreDistanceKm: raw.theatreDistanceKm,
    theatreFacilities: raw.theatreFacilities,
    screenId: raw.screenId !== undefined ? String(raw.screenId) : undefined,
    screenName: raw.screenName,
    format: raw.format,
    language: raw.language,
    showDate: raw.showDate ?? extractLocalDate(rawTime),
    startTime: rawTime,
    endTime: raw.endTime,
    basePrice: raw.basePrice,
    minPrice: raw.minPrice ?? raw.basePrice,
    maxPrice: raw.maxPrice,
    currency: raw.currency ?? 'INR',
    availableSeatsCount: raw.availableSeatsCount ?? raw.availableSeats,
    status: raw.status,
  };
}

function mapSeatStatus(status: string): SeatStatus {
  const upper = status.toUpperCase();

  if (upper === 'LOCKED' || upper === 'RESERVED') return 'RESERVED';
  if (upper === 'BOOKED') return 'BOOKED';
  if (upper === 'BLOCKED') return 'BLOCKED';
  if (upper === 'SELECTED') return 'SELECTED';

  return 'AVAILABLE';
}

function mapSeat(raw: BackendShowSeatDTO): Seat {
  const rowLabel = raw.rowLabel ?? raw.seatRow ?? '';

  const seatCode =
    raw.seatCode ??
    (typeof raw.seatNumber === 'string'
      ? raw.seatNumber
      : `${rowLabel}${raw.seatNumber ?? ''}`);

  const colNum =
    typeof raw.columnNumber === 'number'
      ? raw.columnNumber
      : typeof raw.seatNumber === 'number'
        ? raw.seatNumber
        : Number(String(seatCode).replace(/^\D+/, '')) || 1;

  return {
    id: String(raw.showSeatId ?? raw.id ?? raw.seatId ?? ''),
    seatNumber: seatCode,
    rowLabel,
    columnNumber: colNum,
    category: raw.category ?? raw.seatType ?? 'REGULAR',
    price: Number(raw.price ?? 0),
    status: mapSeatStatus(raw.status),
    isAisleGapAfter: raw.isAisleGapAfter,
  };
}

function mapShowSeatLayout(raw: BackendShowSeatsLayoutDTO): ShowSeatLayout {
  const seats = Array.isArray(raw.seats) ? raw.seats.map(mapSeat) : [];

  const categories: SeatCategorySummary[] =
    raw.categories && raw.categories.length > 0
      ? raw.categories
      : Array.from(
          seats.reduce((acc, seat) => {
            if (!acc.has(seat.category)) {
              acc.set(seat.category, seat.price);
            }
            return acc;
          }, new Map<string, number>()),
        ).map(([name, price]) => ({ name, price }));

  const rawTime = raw.startTime ?? raw.showTime ?? '';

  return {
    showId: String(raw.showId),
    movieId: raw.movieId !== undefined ? String(raw.movieId) : '',
    movieTitle: raw.movieTitle,
    moviePosterUrl: raw.moviePosterUrl,
    language: raw.language,
    format: raw.format,
    theatreId: raw.theatreId !== undefined ? String(raw.theatreId) : '',
    theatreName: raw.theatreName,
    theatreAddress: raw.theatreAddress,
    screenName: raw.screenName,
    showDate: raw.showDate ?? extractLocalDate(rawTime),
    startTime: rawTime,
    currency: raw.currency ?? 'INR',
    maxSeatsPerBooking: raw.maxSeatsPerBooking ?? 10,
    reservationTtlSeconds: raw.reservationTtlSeconds ?? 600,
    categories,
    seats,
  };
}

function normalizeShows(
  payload:
    | BackendShowSummaryDTO[]
    | PaginatedResponse<BackendShowSummaryDTO>
    | ApiEnvelope<BackendShowSummaryDTO[] | PaginatedResponse<BackendShowSummaryDTO>>,
): Show[] {
  const unwrapped = unwrapData(payload);

  if (Array.isArray(unwrapped)) {
    return unwrapped.map(mapShow);
  }

  if (unwrapped && Array.isArray(unwrapped.content)) {
    return unwrapped.content.map(mapShow);
  }

  return [];
}

export const showService = {
  async getShows(params?: ShowQueryParams): Promise<Show[]> {
    const queryParams: Record<string, string | number> = {};

    if (params?.movieId) {
      const numericId = Number(params.movieId);
      queryParams.tmdbMovieId = Number.isNaN(numericId)
        ? params.movieId
        : numericId;
    }

    if (params?.theatreId) {
      const numericTheatre = Number(params.theatreId);
      queryParams.theatreId = Number.isNaN(numericTheatre)
        ? params.theatreId
        : numericTheatre;
    }

    if (params?.city) {
      queryParams.city = params.city;
    }

    const response = await api.get('/shows', {
      params: queryParams,
    });

    const list = normalizeShows(response.data);

    if (params?.date) {
      return list.filter((show) => show.showDate === params.date);
    }

    return list;
  },

  async getShowById(showId: string): Promise<Show> {
    const response = await api.get<
      BackendShowSummaryDTO | ApiEnvelope<BackendShowSummaryDTO>
    >(`/shows/${showId}`);

    return mapShow(unwrapData(response.data));
  },

  async getShowSeats(showId: string): Promise<ShowSeatLayout> {
    const response = await api.get<
      BackendShowSeatsLayoutDTO | ApiEnvelope<BackendShowSeatsLayoutDTO>
    >(`/shows/${showId}/seats`);

    return mapShowSeatLayout(unwrapData(response.data));
  },
};
