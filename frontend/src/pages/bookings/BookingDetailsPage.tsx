import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Download, MapPin, Ticket, XCircle } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { bookingService } from '../../services/bookingService';
import { ticketService } from '../../services/ticketService';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { Booking } from '../../types';
import { formatCurrency, formatDateTime, formatShowDate, formatShowTime } from '../../utils/format';
import { Modal } from '../../components/common/Modal';
import { Skeleton } from '../../components/common/Skeleton';
import { ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

export function BookingDetailsPage() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { showToast } = useToast();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!bookingId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await bookingService.getBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load booking details.').message);
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const handleDownloadPdf = async () => {
    if (!booking?.ticketId) return;
    setIsDownloading(true);
    try {
      await ticketService.downloadTicketPdf(booking.ticketId);
      showToast('Ticket PDF downloaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to download PDF.').message, 'error');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCancel = async () => {
    if (!booking) return;
    setIsCancelling(true);
    try {
      const updated = await bookingService.cancelBooking(booking.id);
      setBooking(updated);
      setCancelOpen(false);
      showToast('Booking cancelled.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to cancel booking.').message, 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <MainLayout>
      <div className="cinema-container max-w-3xl space-y-6 py-8">
        <div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cinema-muted hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Bookings
          </Link>
        </div>

        {isLoading ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : error || !booking ? (
          <ErrorState
            title="Booking unavailable"
            message={error || 'Unable to load booking details.'}
            onRetry={() => void loadBooking()}
          />
        ) : (
          <div className="cinema-card space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cinema-border pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cinema-elevated px-3 py-1 text-xs font-bold uppercase text-white">
                    {booking.status}
                  </span>
                  <span className="rounded-full border border-cinema-border px-3 py-1 text-xs text-cinema-muted">
                    Payment: {booking.paymentStatus}
                  </span>
                </div>
                <h1 className="mt-3 text-2xl font-extrabold text-white">{booking.movieTitle}</h1>
                <p className="mt-1 text-xs text-cinema-muted">
                  Booking ID:{' '}
                  <span className="font-mono text-zinc-200">
                    {booking.bookingReference || booking.id}
                  </span>{' '}
                  · Created {formatDateTime(booking.createdAt)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-cinema-border bg-cinema-elevated p-4">
                <p className="text-xs uppercase tracking-wider text-cinema-muted">Venue</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-white">
                  <MapPin className="h-4 w-4 text-cinema-accent" />
                  {booking.theatreName} · {booking.screenName}
                </p>
                {booking.theatreAddress && (
                  <p className="mt-1 text-xs text-cinema-muted">{booking.theatreAddress}</p>
                )}
              </div>

              <div className="rounded-xl border border-cinema-border bg-cinema-elevated p-4">
                <p className="text-xs uppercase tracking-wider text-cinema-muted">Schedule</p>
                <p className="mt-1 flex items-center gap-2 font-semibold text-white">
                  <Calendar className="h-4 w-4 text-cinema-accent" />
                  {formatShowDate(booking.showDate)}
                </p>
                <p className="mt-1 flex items-center gap-2 text-xs text-zinc-300">
                  <Clock className="h-3.5 w-3.5 text-cinema-accent" />
                  {formatShowTime(booking.startTime)}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-cinema-border bg-cinema-elevated p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-cinema-muted">
                Seat & Price Breakdown
              </h2>
              <div className="space-y-2 text-sm">
                {booking.seats.map((seat) => (
                  <div key={seat.seatId} className="flex justify-between text-zinc-300">
                    <span>
                      <span className="font-mono font-semibold text-white">{seat.seatNumber}</span>{' '}
                      ({seat.category})
                    </span>
                    <span>{formatCurrency(seat.price, booking.currency)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-cinema-border pt-2 text-zinc-300">
                  <span>Convenience Fee</span>
                  <span>{formatCurrency(booking.convenienceFee ?? 0, booking.currency)}</span>
                </div>
                <div className="flex justify-between text-zinc-300">
                  <span>Taxes</span>
                  <span>{formatCurrency(booking.taxAmount ?? 0, booking.currency)}</span>
                </div>
                <div className="flex justify-between border-t border-cinema-border pt-2 text-base font-bold text-white">
                  <span>Total</span>
                  <span>{formatCurrency(booking.totalAmount, booking.currency)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {booking.status === 'CONFIRMED' && booking.ticketId && (
                <>
                  <Link to={`/tickets/${booking.ticketId}`} className="cinema-btn-primary">
                    <Ticket className="h-4 w-4" />
                    View Digital Ticket
                  </Link>
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => void handleDownloadPdf()}
                    className="cinema-btn-secondary"
                  >
                    {isDownloading ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Download PDF
                  </button>
                </>
              )}

              {booking.status === 'PENDING_PAYMENT' && (
                <Link
                  to={`/checkout?bookingId=${encodeURIComponent(booking.id)}`}
                  className="cinema-btn-primary"
                >
                  Complete Payment
                </Link>
              )}

              {booking.cancellable && booking.status === 'CONFIRMED' && (
                <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="cinema-btn-ghost border border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  <XCircle className="h-4 w-4" />
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        )}

        <Modal
          isOpen={cancelOpen}
          onClose={() => !isCancelling && setCancelOpen(false)}
          title="Confirm Booking Cancellation"
          description="This action cannot be undone. Refund eligibility follows the theatre policy."
        >
          <div className="flex justify-end gap-3">
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => setCancelOpen(false)}
              className="cinema-btn-secondary"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => void handleCancel()}
              className="cinema-btn-primary"
            >
              {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
            </button>
          </div>
        </Modal>
      </div>
    </MainLayout>
  );
}
