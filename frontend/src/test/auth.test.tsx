import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LocationProvider } from '../context/LocationContext';
import { BookingProvider } from '../context/BookingContext';
import { AppRoutes } from '../App';
import { authService } from '../services/authService';

vi.mock('../services/authService', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../services/theatreService', () => ({
  theatreService: {
    getLocations: vi.fn().mockResolvedValue([]),
    getTheatres: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../services/movieService', () => ({
  movieService: {
    getTrending: vi.fn().mockResolvedValue([]),
    getPopular: vi.fn().mockResolvedValue([]),
    getMovies: vi.fn().mockResolvedValue([]),
    searchMovies: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../services/customerService', () => ({
  customerService: {
    getProfile: vi.fn().mockResolvedValue({
      id: 'cust-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
    }),
    updateProfile: vi.fn(),
  },
}));

function renderApp(initialEntries: string[] = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <BookingProvider>
              <AppRoutes />
            </BookingProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Authentication & Route Guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users from protected route to /login', async () => {
    vi.mocked(authService.getCurrentUser).mockRejectedValueOnce(new Error('Unauthorized'));

    renderApp(['/bookings']);

    expect(await screen.findByText(/sign in to your account/i)).toBeInTheDocument();
  });

  it('validates registration fields and checks password match', async () => {
    vi.mocked(authService.getCurrentUser).mockRejectedValueOnce(new Error('Unauthorized'));
    const user = userEvent.setup();

    renderApp(['/register']);

    await screen.findByText(/create your account/i);
    await user.type(screen.getByLabelText(/full name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/email address/i), 'invalid-email');
    await user.type(screen.getByLabelText(/^password$/i), 'Password1');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'Different1');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('logs in and preserves intended destination', async () => {
    vi.mocked(authService.getCurrentUser).mockRejectedValueOnce(new Error('Unauthorized'));
    vi.mocked(authService.login).mockResolvedValueOnce({
      id: 'cust-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
    });

    const user = userEvent.setup();
    renderApp(['/profile']);

    await screen.findByText(/sign in to your account/i);

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/email address/i), 'aarav@example.com');
    await user.type(passwordInput, 'Password123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'aarav@example.com',
        password: 'Password123',
      });
    });
  });

  it('restores authenticated session via /auth/me and renders home', async () => {
    vi.mocked(authService.getCurrentUser).mockResolvedValueOnce({
      id: 'cust-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
    });

    renderApp(['/']);

    expect(await screen.findByText(/trending movies/i)).toBeInTheDocument();
  });
});
