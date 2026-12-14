import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Home,
  ListChecks,
  MapPin,
  RefreshCw,
  Ticket as TicketIcon,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { bookingService } from '../../services/bookingService';
import { ticketService } from '../../services/ticketService';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { Booking } from '../../types';
import { formatCurrency, formatShowDate, formatShowTime } from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

export function BookingConfirmationPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { showToast } = useToast();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!bookingId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingService.getBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load booking confirmation.').message);
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const handleDownloadPdf = async () => {
    if (!booking?.ticketId) return;
    setIsDownloadingPdf(true);
    try {
      await ticketService.downloadTicketPdf(
        booking.ticketId,
        `CineVault-Ticket-${booking.ticketId}.pdf`,
      );
      showToast('Ticket PDF downloaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to download ticket PDF.').message, 'error');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <MainLayout>
      <div className="cinema-container max-w-3xl py-8 sm:py-10">
        {isLoading ? (
          <Skeleton className="h-[460px] w-full" />
        ) : error || !booking ? (
          <ErrorState
            title="Unable to verify booking"
            message={error || 'Booking record could not be retrieved.'}
            onRetry={() => void loadBooking()}
          />
        ) : booking.status !== 'CONFIRMED' ? (
          <div className="cinema-card space-y-5 border-[rgba(243,182,77,0.4)] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[rgba(243,182,77,0.4)] bg-[rgba(243,182,77,0.1)] text-cx-warning">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-heading text-2xl font-bold text-cx-text">
                {booking.status === 'PENDING' || booking.status === 'PENDING_PAYMENT'
                  ? 'Payment Pending Verification'
                  : `Booking Status: ${booking.status}`}
              </h1>
              <p className="mt-2 text-xs text-cx-secondary">
                {booking.status === 'PENDING' || booking.status === 'PENDING_PAYMENT'
                  ? 'This booking has not been confirmed by payment verification yet.'
                  : 'This booking is not in a confirmed state, so no ticket has been issued.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void loadBooking()}
                className="cinema-btn-secondary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Status
              </button>
              {(booking.status === 'PENDING' || booking.status === 'PENDING_PAYMENT') && (
                <Link
                  to={`/checkout?bookingId=${encodeURIComponent(booking.id)}`}
                  className="cinema-btn-primary"
                >
                  Complete Payment
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="cinema-card overflow-hidden border-[rgba(70,160,245,0.35)]">
            <div className="border-b border-[rgba(120,170,220,0.16)] bg-gradient-to-b from-[#133A68]/65 to-cx-surface px-6 py-8 text-center sm:px-10">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-cx-focus bg-cx-action text-white shadow-blueGlow">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <span className="inline-block rounded-full border border-[rgba(85,185,255,0.4)] bg-cx-action/20 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cx-blue-soft">
                Booking Confirmed
              </span>
              <h1 className="mt-3 font-heading text-2xl font-bold text-cx-text sm:text-3xl">
                Your seats are locked in!
              </h1>
              <p className="mt-1.5 font-mono text-xs text-cx-secondary">
                Booking ID:{' '}
                <span className="font-semibold text-cx-text">
                  {booking.bookingReference || booking.id}
                </span>
              </p>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <div className="grid gap-4 rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-5 sm:grid-cols-2">
                <div>
                  <p className="cx-label text-[10px]">Movie</p>
                  <p className="mt-1 font-heading text-base font-bold text-cx-text">
                    {booking.movieTitle}
                  </p>
                </div>
                <div>
                  <p className="cx-label text-[10px]">Theatre &amp; Screen</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-cx-text">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                    {booking.theatreName} · {booking.screenName}
                  </p>
                </div>
                <div>
                  <p className="cx-label text-[10px]">Date &amp; Time</p>
                  <p className="mt-1 flex items-center gap-2 font-mono text-xs text-cx-text">
                    <Calendar className="h-3.5 w-3.5 text-cx-blue-electric" />
                    {formatShowDate(booking.showDate)}
                    <Clock className="ml-1 h-3.5 w-3.5 text-cx-blue-electric" />
                    {formatShowTime(booking.startTime)}
                  </p>
                </div>
                <div>
                  <p className="cx-label text-[10px]">Seats</p>
                  <p className="mt-1 font-mono text-sm font-bold text-cx-blue-soft">
                    {booking.seats.map((s) => s.seatNumber).join(', ')}
                  </p>
                </div>
                <div>
                  <p className="cx-label text-[10px]">Amount Paid</p>
                  <p className="mt-1 font-mono text-base font-bold text-cx-text">
                    {formatCurrency(booking.totalAmount, booking.currency)}
                  </p>
                </div>
                <div>
                  <p className="cx-label text-[10px]">Payment Status</p>
                  <p className="mt-1 font-mono text-xs font-semibold text-cx-success">
                    {booking.paymentStatus}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {booking.ticketId && (
                  <>
                    <Link
                      to={`/tickets/${booking.ticketId}`}
                      className="cinema-btn-primary w-full py-3"
                    >
                      <TicketIcon className="h-4 w-4" />
                      View Digital Ticket
                    </Link>
                    <button
                      type="button"
                      disabled={isDownloadingPdf}
                      onClick={() => void handleDownloadPdf()}
                      className="cinema-btn-secondary w-full py-3"
                    >
                      {isDownloadingPdf ? (
                        <>
                          <Spinner className="h-3.5 w-3.5" />
                          Downloading PDF...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" />
                          Download PDF Ticket
                        </>
                      )}
                    </button>
                  </>
                )}
                <Link to="/bookings" className="cinema-btn-secondary w-full py-3">
                  <ListChecks className="h-4 w-4" />
                  Go to My Bookings
                </Link>
                <Link
                  to="/"
                  className="cinema-btn-ghost w-full border border-[rgba(120,170,220,0.16)] py-3"
                >
                  <Home className="h-4 w-4" />
                  Return Home
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
