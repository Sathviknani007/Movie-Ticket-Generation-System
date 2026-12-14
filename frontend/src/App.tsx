import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { BookingProvider } from './context/BookingContext';
import { ProtectedRoute, PublicOnlyRoute } from './routes/RouteGuards';

import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { HomePage } from './pages/home/HomePage';
import { MovieDetailsPage } from './pages/movies/MovieDetailsPage';
import { TheatresPage } from './pages/theatres/TheatresPage';
import { ShowsPage } from './pages/shows/ShowsPage';
import { SeatSelectionPage } from './pages/seats/SeatSelectionPage';
import { CheckoutPage } from './pages/checkout/CheckoutPage';
import { BookingConfirmationPage } from './pages/bookings/BookingConfirmationPage';
import { MyBookingsPage } from './pages/bookings/MyBookingsPage';
import { BookingDetailsPage } from './pages/bookings/BookingDetailsPage';
import { DigitalTicketPage } from './pages/tickets/DigitalTicketPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { TicketVerificationPage } from './pages/tickets/TicketVerificationPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Public Ticket Verification Routes */}
      <Route path="/verify/:token" element={<TicketVerificationPage />} />
      <Route path="/tickets/verify/:token" element={<TicketVerificationPage />} />

      {/* Protected Customer Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/movies/:movieId" element={<MovieDetailsPage />} />
        <Route path="/theatres" element={<TheatresPage />} />
        <Route path="/shows" element={<ShowsPage />} />
        <Route path="/shows/:showId/seats" element={<SeatSelectionPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/booking/confirmation/:bookingId" element={<BookingConfirmationPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route path="/bookings/:bookingId" element={<BookingDetailsPage />} />
        <Route path="/tickets/:ticketId" element={<DigitalTicketPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <BookingProvider>
              <AppRoutes />
            </BookingProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
