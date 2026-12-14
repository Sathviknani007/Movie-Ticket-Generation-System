import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LocationProvider } from '../context/LocationContext';
import { BookingProvider } from '../context/BookingContext';
import { SeatSelectionPage } from '../pages/seats/SeatSelectionPage';
import { CheckoutPage } from '../pages/checkout/CheckoutPage';
import { BookingConfirmationPage } from '../pages/bookings/BookingConfirmationPage';
import { authService } from '../services/authService';
import { showService } from '../services/showService';
import { bookingService } from '../services/bookingService';
import { paymentService } from '../services/paymentService';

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

vi.mock('../services/showService', () => ({
  showService: {
    getShowSeats: vi.fn(),
  },
}));

vi.mock('../services/bookingService', () => ({
  bookingService: {
    createBooking: vi.fn(),
    getBookingById: vi.fn(),
  },
}));

vi.mock('../services/paymentService', () => ({
  paymentService: {
    initiatePayment: vi.fn(),
    processPayment: vi.fn(),
    getPayment: vi.fn(),
  },
}));

describe('Seat Selection, Checkout & Confirmation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 'cust-1',
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
    });
  });

  it('selects available seats, prevents booked seats, and calculates backend price dynamically', async () => {
    vi.mocked(showService.getShowSeats).mockResolvedValueOnce({
      showId: 'show-1',
      movieId: 'mov-1',
      movieTitle: 'Interstellar',
      theatreId: 'th-1',
      theatreName: 'IMAX Theatre',
      screenName: 'Screen 1',
      showDate: '2026-12-15',
      startTime: '19:30',
      currency: 'INR',
      maxSeatsPerBooking: 4,
      categories: [
        { name: 'Silver', price: 200 },
        { name: 'Gold', price: 250 },
      ],
      seats: [
        { id: 's-a5', seatNumber: 'A5', rowLabel: 'A', columnNumber: 5, category: 'Silver', price: 200, status: 'AVAILABLE' },
        { id: 's-a6', seatNumber: 'A6', rowLabel: 'A', columnNumber: 6, category: 'Silver', price: 200, status: 'AVAILABLE' },
        { id: 's-a7', seatNumber: 'A7', rowLabel: 'A', columnNumber: 7, category: 'Silver', price: 200, status: 'BOOKED' },
        { id: 's-b7', seatNumber: 'B7', rowLabel: 'B', columnNumber: 7, category: 'Gold', price: 250, status: 'AVAILABLE' },
      ],
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/shows/show-1/seats']}>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <BookingProvider>
                <Routes>
                  <Route path="/shows/:showId/seats" element={<SeatSelectionPage />} />
                </Routes>
              </BookingProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const a5 = await screen.findByRole('button', { name: /Seat A5/i });
    const a6 = screen.getByRole('button', { name: /Seat A6/i });
    const a7 = screen.getByRole('button', { name: /Seat A7/i });
    const b7 = screen.getByRole('button', { name: /Seat B7/i });

    expect(a7).toBeDisabled();

    await user.click(a5);
    await user.click(a6);
    await user.click(b7);

    expect(screen.getByText('A5, A6, B7')).toBeInTheDocument();
    expect(screen.getByText('₹650')).toBeInTheDocument();
  });

  it('initiates and processes mock payment on backend, and only confirms on CONFIRMED status', async () => {
    vi.mocked(bookingService.getBookingById)
      .mockResolvedValueOnce({
        id: 'bkg-1',
        showId: 'show-1',
        movieId: 'mov-1',
        movieTitle: 'Interstellar',
        theatreId: 'th-1',
        theatreName: 'IMAX Theatre',
        screenName: 'Screen 1',
        showDate: '2026-12-15',
        startTime: '19:30',
        seats: [{ seatId: 's-a5', seatNumber: 'A5', category: 'Silver', price: 200 }],
        subtotalAmount: 200,
        convenienceFee: 0,
        taxAmount: 0,
        totalAmount: 200,
        currency: 'INR',
        status: 'PENDING',
        paymentStatus: 'PENDING',
        createdAt: '2026-12-14T10:00:00Z',
      })
      .mockResolvedValueOnce({
        id: 'bkg-1',
        showId: 'show-1',
        movieId: 'mov-1',
        movieTitle: 'Interstellar',
        theatreId: 'th-1',
        theatreName: 'IMAX Theatre',
        screenName: 'Screen 1',
        showDate: '2026-12-15',
        startTime: '19:30',
        seats: [{ seatId: 's-a5', seatNumber: 'A5', category: 'Silver', price: 200 }],
        subtotalAmount: 200,
        convenienceFee: 0,
        taxAmount: 0,
        totalAmount: 200,
        currency: 'INR',
        status: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        ticketId: 'tkt-1',
        createdAt: '2026-12-14T10:00:00Z',
      })
      .mockResolvedValueOnce({
        id: 'bkg-1',
        showId: 'show-1',
        movieId: 'mov-1',
        movieTitle: 'Interstellar',
        theatreId: 'th-1',
        theatreName: 'IMAX Theatre',
        screenName: 'Screen 1',
        showDate: '2026-12-15',
        startTime: '19:30',
        seats: [{ seatId: 's-a5', seatNumber: 'A5', category: 'Silver', price: 200 }],
        subtotalAmount: 200,
        convenienceFee: 0,
        taxAmount: 0,
        totalAmount: 200,
        currency: 'INR',
        status: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        ticketId: 'tkt-1',
        createdAt: '2026-12-14T10:00:00Z',
      });

    vi.mocked(paymentService.initiatePayment).mockResolvedValueOnce({
      paymentId: 'pay-1',
      bookingId: 'bkg-1',
      transactionReference: 'MOCK-TXN-123',
      amount: 200,
      currency: 'INR',
      status: 'PENDING',
      availablePaymentOptions: ['MOCK_UPI', 'MOCK_CARD', 'MOCK_NETBANKING'],
    });

    vi.mocked(paymentService.processPayment).mockResolvedValueOnce({
      paymentId: 'pay-1',
      bookingId: 'bkg-1',
      transactionReference: 'MOCK-TXN-123',
      amount: 200,
      currency: 'INR',
      paymentStatus: 'SUCCESS',
      bookingStatus: 'CONFIRMED',
      ticketId: 'tkt-1',
      ticketCode: 'TKT-1001',
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/checkout?bookingId=bkg-1']}>
        <ToastProvider>
          <AuthProvider>
            <LocationProvider>
              <BookingProvider>
                <Routes>
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route
                    path="/booking/confirmation/:bookingId"
                    element={<BookingConfirmationPage />}
                  />
                </Routes>
              </BookingProvider>
            </LocationProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const payButton = await screen.findByRole('button', { name: /pay ₹200/i });
    await user.click(payButton);

    await waitFor(() => {
      expect(paymentService.initiatePayment).toHaveBeenCalledWith({ bookingId: 'bkg-1' });
      expect(paymentService.processPayment).toHaveBeenCalledWith('pay-1', {
        outcome: 'SUCCESS',
        paymentMethod: 'MOCK_UPI',
      });
    });

    expect(await screen.findByText(/your seats are locked in!/i)).toBeInTheDocument();
  });
});
