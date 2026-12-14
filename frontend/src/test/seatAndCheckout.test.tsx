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
import { openRazorpayCheckout } from '../utils/razorpay';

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
    createPaymentOrder: vi.fn(),
    verifyPayment: vi.fn(),
  },
}));

vi.mock('../utils/razorpay', () => ({
  openRazorpayCheckout: vi.fn(),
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

  it('opens Razorpay checkout, verifies payment on backend, and only confirms on CONFIRMED status', async () => {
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
        convenienceFee: 30,
        taxAmount: 10,
        totalAmount: 240,
        currency: 'INR',
        status: 'PENDING_PAYMENT',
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
        convenienceFee: 30,
        taxAmount: 10,
        totalAmount: 240,
        currency: 'INR',
        status: 'CONFIRMED',
        paymentStatus: 'CAPTURED',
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
        convenienceFee: 30,
        taxAmount: 10,
        totalAmount: 240,
        currency: 'INR',
        status: 'CONFIRMED',
        paymentStatus: 'CAPTURED',
        ticketId: 'tkt-1',
        createdAt: '2026-12-14T10:00:00Z',
      });

    vi.mocked(paymentService.createPaymentOrder).mockResolvedValueOnce({
      razorpayOrderId: 'order_123',
      razorpayKeyId: 'rzp_test_123',
      amount: 24000,
      currency: 'INR',
      bookingId: 'bkg-1',
    });

    vi.mocked(openRazorpayCheckout).mockImplementationOnce(async (options) => {
      options.handler({
        razorpay_order_id: 'order_123',
        razorpay_payment_id: 'pay_456',
        razorpay_signature: 'sig_789',
      });
      return { open: vi.fn(), on: vi.fn() };
    });

    vi.mocked(paymentService.verifyPayment).mockResolvedValueOnce({
      verified: true,
      bookingId: 'bkg-1',
      bookingStatus: 'CONFIRMED',
      paymentStatus: 'CAPTURED',
      ticketId: 'tkt-1',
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

    const payButton = await screen.findByRole('button', { name: /pay ₹240/i });
    await user.click(payButton);

    await waitFor(() => {
      expect(paymentService.verifyPayment).toHaveBeenCalledWith({
        bookingId: 'bkg-1',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'sig_789',
      });
    });

    expect(await screen.findByText(/your seats are locked in!/i)).toBeInTheDocument();
  });
});
