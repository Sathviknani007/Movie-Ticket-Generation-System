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
      <div className="cinema-container max-w-3xl py-10">
        {isLoading ? (
          <Skeleton className="h-[460px] w-full rounded-3xl" />
        ) : error || !booking ? (
          <ErrorState
            title="Unable to verify booking"
            message={error || 'Booking record could not be retrieved.'}
            onRetry={() => void loadBooking()}
          />
        ) : booking.status !== 'CONFIRMED' ? (
          <div className="cinema-card space-y-5 border-amber-500/35 p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/35 bg-amber-500/10 text-amber-400">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white">
                {booking.status === 'PENDING_PAYMENT'
                  ? 'Payment Pending Verification'
                  : `Booking Status: ${booking.status}`}
              </h1>
              <p className="mt-2 text-sm text-cinema-muted">
                {booking.status === 'PENDING_PAYMENT'
                  ? 'This booking has not been confirmed by payment verification yet.'
                  : 'This booking is not in a confirmed state, so no ticket has been issued.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={() => void loadBooking()} className="cinema-btn-secondary">
                <RefreshCw className="h-4 w-4" />
                Refresh Status
              </button>
              {booking.status === 'PENDING_PAYMENT' && (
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
          <div className="cinema-card overflow-hidden border-emerald-500/30">
            <div className="border-b border-cinema-border bg-emerald-500/10 px-6 py-8 text-center sm:px-10">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                Booking Confirmed
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
                Your seats are locked in!
              </h1>
              <p className="mt-1.5 text-sm text-zinc-300">
                Booking ID:{' '}
                <span className="font-mono font-semibold text-white">
                  {booking.bookingReference || booking.id}
                </span>
              </p>
            </div>

            <div className="space-y-6 p-6 sm:p-8">
              <div className="grid gap-4 rounded-2xl border border-cinema-border bg-cinema-elevated p-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinema-muted">Movie</p>
                  <p className="mt-1 text-base font-bold text-white">{booking.movieTitle}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinema-muted">
                    Theatre & Screen
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-white">
                    <MapPin className="h-4 w-4 shrink-0 text-cinema-accent" />
                    {booking.theatreName} · {booking.screenName}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinema-muted">Date & Time</p>
                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-white">
                    <Calendar className="h-4 w-4 text-cinema-accent" />
                    {formatShowDate(booking.showDate)}
                    <Clock className="ml-1 h-4 w-4 text-cinema-accent" />
                    {formatShowTime(booking.startTime)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinema-muted">Seats</p>
                  <p className="mt-1 font-mono text-sm font-bold text-white">
                    {booking.seats.map((s) => s.seatNumber).join(', ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinema-muted">Amount Paid</p>
                  <p className="mt-1 text-base font-extrabold text-white">
                    {formatCurrency(booking.totalAmount, booking.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-cinema-muted">
                    Payment Status
                  </p>
                  <p className="mt-1 text-sm font-semibold text-emerald-400">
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
                          <Spinner className="h-4 w-4" />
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
                <Link to="/" className="cinema-btn-ghost border border-cinema-border w-full py-3">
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
