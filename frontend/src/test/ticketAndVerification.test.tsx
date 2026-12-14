import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LocationProvider } from '../context/LocationContext';
import { BookingProvider } from '../context/BookingContext';
import { DigitalTicketPage } from '../pages/tickets/DigitalTicketPage';
import { TicketVerificationPage } from '../pages/tickets/TicketVerificationPage';
import { MyBookingsPage } from '../pages/bookings/MyBookingsPage';
import { authService } from '../services/authService';
import { ticketService } from '../services/ticketService';
import { bookingService } from '../services/bookingService';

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
  },
}));

vi.mock('../services/ticketService', () => ({
  ticketService: {
    getTicketById: vi.fn(),
    downloadTicketPdf: vi.fn(),
    verifyTicket: vi.fn(),
  },
}));

vi.mock('../services/bookingService', () => ({
  bookingService: {
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

describe('Tickets, Verification & My Bookings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'cust-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
    });
  });

  it('renders backend QR code on digital ticket and downloads PDF', async () => {
    vi.mocked(ticketService.getTicketById).mockResolvedValueOnce({
      id: 'tkt-1',
      ticketCode: 'CV-1001',
      bookingId: 'bkg-1',
      movieTitle: 'Interstellar',
      theatreName: 'PVR Forum',
      theatreAddress: 'Kukatpally, Hyderabad',
      screenName: 'Audi 2',
      showDate: '2026-12-20',
      startTime: '20:00',
      seatNumbers: ['B4', 'B5'],
      amountPaid: 500,
      currency: 'INR',
      bookingStatus: 'CONFIRMED',
      qrCodeImageBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      issuedAt: '2026-12-14T10:00:00Z',
    });
    vi.mocked(ticketService.downloadTicketPdf).mockResolvedValueOnce();

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/tickets/tkt-1']}>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <BookingProvider>
                <Routes>
                  <Route path="/tickets/:ticketId" element={<DigitalTicketPage />} />
                </Routes>
              </BookingProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('CV-1001')).toBeInTheDocument();
    const qrImg = screen.getByAltText(/entry qr code/i);
    expect(qrImg).toHaveAttribute('src', expect.stringContaining('data:image/png;base64,'));

    await user.click(screen.getByRole('button', { name: /download pdf ticket/i }));
    await waitFor(() => {
      expect(ticketService.downloadTicketPdf).toHaveBeenCalledWith(
        'tkt-1',
        'CineVault-Ticket-CV-1001.pdf',
      );
    });
  });

  it('displays public ticket verification status from backend', async () => {
    vi.mocked(ticketService.verifyTicket).mockResolvedValueOnce({
      valid: true,
      status: 'VALID',
      message: 'Ticket is valid for auditorium entry.',
      ticket: {
        ticketCode: 'CV-1001',
        movieTitle: 'Interstellar',
        seatNumbers: ['B4', 'B5'],
      },
    });

    render(
      <MemoryRouter initialEntries={['/verify/sample-token']}>
        <Routes>
          <Route path="/verify/:token" element={<TicketVerificationPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/valid ticket/i)).toBeInTheDocument();
    expect(screen.getByText('CV-1001')).toBeInTheDocument();
  });

  it('lists booking history and cancels an eligible booking via modal', async () => {
    vi.mocked(bookingService.getMyBookings).mockResolvedValueOnce({
      items: [
        {
          id: 'bkg-1',
          bookingReference: 'REF-1',
          showId: 'show-1',
          movieId: 'mov-1',
          movieTitle: 'Interstellar',
          theatreId: 'th-1',
          theatreName: 'PVR Forum',
          screenName: 'Audi 2',
          showDate: '2026-12-28',
          startTime: '20:00',
          seats: [{ seatId: 's-1', seatNumber: 'B4', category: 'Gold', price: 250 }],
          subtotalAmount: 250,
          convenienceFee: 25,
          taxAmount: 10,
          totalAmount: 285,
          currency: 'INR',
          status: 'CONFIRMED',
          paymentStatus: 'CAPTURED',
          ticketId: 'tkt-1',
          cancellable: true,
          createdAt: '2026-12-14T10:00:00Z',
        },
      ],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      last: true,
    });

    vi.mocked(bookingService.cancelBooking).mockResolvedValueOnce({
      id: 'bkg-1',
      bookingReference: 'REF-1',
      showId: 'show-1',
      movieId: 'mov-1',
      movieTitle: 'Interstellar',
      theatreId: 'th-1',
      theatreName: 'PVR Forum',
      screenName: 'Audi 2',
      showDate: '2026-12-28',
      startTime: '20:00',
      seats: [{ seatId: 's-1', seatNumber: 'B4', category: 'Gold', price: 250 }],
      subtotalAmount: 250,
      convenienceFee: 25,
      taxAmount: 10,
      totalAmount: 285,
      currency: 'INR',
      status: 'CANCELLED',
      paymentStatus: 'REFUND_INITIATED',
      cancellable: false,
      createdAt: '2026-12-14T10:00:00Z',
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <BookingProvider>
                <Routes>
                  <Route path="/bookings" element={<MyBookingsPage />} />
                </Routes>
              </BookingProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Interstellar')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('bkg-1', undefined);
    });
  });
});
