import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LocationProvider } from '../context/LocationContext';
import { BookingProvider } from '../context/BookingContext';
import { MovieSearchBar } from '../components/movie/MovieSearchBar';
import { MovieDetailsPage } from '../pages/movies/MovieDetailsPage';
import { authService } from '../services/authService';
import { movieService } from '../services/movieService';
import { showService } from '../services/showService';

vi.mock('../services/authService', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../services/movieService', () => ({
  movieService: {
    searchMovies: vi.fn(),
    getMovieById: vi.fn(),
  },
}));

vi.mock('../services/showService', () => ({
  showService: {
    getShows: vi.fn(),
  },
}));

vi.mock('../services/theatreService', () => ({
  theatreService: {
    getLocations: vi.fn().mockResolvedValue([]),
  },
}));

describe('Movie Search & Movie Details', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'cust-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
    });
  });

  it('debounces movie search requests and displays results or empty state', async () => {
    vi.mocked(movieService.searchMovies).mockResolvedValueOnce([
      {
        id: 'mov-1',
        title: 'Interstellar',
        overview: 'Space exploration epic.',
        posterUrl: '',
        genres: ['Sci-Fi'],
        releaseDate: '2014-11-07',
        rating: 8.7,
      },
    ]);

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <MovieSearchBar />
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const input = screen.getByPlaceholderText(/search movies by title/i);
    await user.type(input, 'Inter');

    await waitFor(
      () => {
        expect(movieService.searchMovies).toHaveBeenCalledWith('Inter', undefined);
      },
      { timeout: 1000 },
    );

    expect(await screen.findByText('Interstellar')).toBeInTheDocument();
  });

  it('renders movie details and groups backend showtimes by theatre', async () => {
    window.localStorage.setItem(
      'cinevault_selected_location',
      JSON.stringify({ city: 'Hyderabad', area: 'Banjara Hills' }),
    );

    vi.mocked(movieService.getMovieById).mockResolvedValueOnce({
      id: 'mov-1',
      title: 'Dune: Part Two',
      overview: 'Paul Atreides unites with the Fremen.',
      posterUrl: '',
      genres: ['Sci-Fi', 'Adventure'],
      releaseDate: '2024-03-01',
      runtimeMinutes: 166,
      language: 'English',
      rating: 8.6,
    });

    vi.mocked(showService.getShows).mockResolvedValueOnce([
      {
        id: 'show-101',
        movieId: 'mov-1',
        theatreId: 'th-1',
        theatreName: 'PVR Next Galleria',
        theatreAddress: 'Panjagutta, Hyderabad',
        screenName: 'Audi 1',
        format: 'IMAX',
        showDate: '2026-12-14',
        startTime: '18:30',
        minPrice: 250,
        currency: 'INR',
        status: 'SCHEDULED',
      },
    ]);

    render(
      <MemoryRouter initialEntries={['/movies/mov-1']}>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <BookingProvider>
                <Routes>
                  <Route path="/movies/:movieId" element={<MovieDetailsPage />} />
                </Routes>
              </BookingProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Dune: Part Two')).toBeInTheDocument();
    expect(await screen.findByText('PVR Next Galleria')).toBeInTheDocument();
    expect(screen.getByText(/06:30 pm/i)).toBeInTheDocument();

    expect(showService.getShows).toHaveBeenCalledWith(
      expect.objectContaining({
        movieId: 'mov-1',
        city: 'Hyderabad',
        area: 'Banjara Hills',
      }),
    );
  });
});
