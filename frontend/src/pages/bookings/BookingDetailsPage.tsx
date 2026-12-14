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
      <div className="cinema-container max-w-4xl space-y-6 py-6 sm:py-8">
        <div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cx-secondary transition-colors hover:text-cx-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Bookings
          </Link>
        </div>

        {isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : error || !booking ? (
          <ErrorState
            title="Booking unavailable"
            message={error || 'Unable to load booking details.'}
            onRetry={() => void loadBooking()}
          />
        ) : (
          <div className="cinema-card space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(255,255,255,0.07)] pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[rgba(70,160,245,0.35)] bg-cx-action/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cx-blue-soft">
                    {booking.status}
                  </span>
                  <span className="rounded-full border border-[rgba(120,170,220,0.16)] bg-cx-app px-3 py-0.5 font-mono text-[11px] text-cx-secondary">
                    Payment: {booking.paymentStatus}
                  </span>
                </div>
                <h1 className="mt-3 font-heading text-2xl font-bold text-cx-text">
                  {booking.movieTitle}
                </h1>
                <p className="mt-1 font-mono text-xs text-cx-muted">
                  Booking ID:{' '}
                  <span className="text-cx-secondary">
                    {booking.bookingReference || booking.id}
                  </span>{' '}
                  · Created {formatDateTime(booking.createdAt)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-4">
                <p className="cx-label text-[10px]">Venue</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-cx-text">
                  <MapPin className="h-3.5 w-3.5 text-cx-blue-electric" />
                  {booking.theatreName} · {booking.screenName}
                </p>
                {booking.theatreAddress && (
                  <p className="mt-1 text-cx-secondary">{booking.theatreAddress}</p>
                )}
              </div>

              <div className="rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-4">
                <p className="cx-label text-[10px]">Schedule</p>
                <p className="mt-1.5 flex items-center gap-2 font-mono text-sm font-semibold text-cx-text">
                  <Calendar className="h-3.5 w-3.5 text-cx-blue-electric" />
                  {formatShowDate(booking.showDate)}
                </p>
                <p className="mt-1 flex items-center gap-2 font-mono text-xs text-cx-secondary">
                  <Clock className="h-3.5 w-3.5 text-cx-blue-electric" />
                  {formatShowTime(booking.startTime)}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-5">
              <h2 className="cx-label text-[10px]">Seat &amp; Price Breakdown</h2>
              <div className="space-y-2 text-xs">
                {booking.seats.map((seat) => (
                  <div key={seat.seatId} className="flex justify-between text-cx-secondary">
                    <span>
                      <span className="font-mono font-semibold text-cx-text">
                        {seat.seatNumber}
                      </span>{' '}
                      ({seat.category})
                    </span>
                    <span className="font-mono text-cx-text">
                      {formatCurrency(seat.price, booking.currency)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[rgba(255,255,255,0.06)] pt-2 text-cx-secondary">
                  <span>Convenience Fee</span>
                  <span className="font-mono text-cx-text">
                    {formatCurrency(booking.convenienceFee ?? 0, booking.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-cx-secondary">
                  <span>Taxes</span>
                  <span className="font-mono text-cx-text">
                    {formatCurrency(booking.taxAmount ?? 0, booking.currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[rgba(255,255,255,0.08)] pt-3 text-sm font-bold text-cx-text">
                  <span>Total</span>
                  <span className="font-mono">
                    {formatCurrency(booking.totalAmount, booking.currency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {booking.status === 'CONFIRMED' && booking.ticketId && (
                <>
                  <Link to={`/tickets/${booking.ticketId}`} className="cinema-btn-primary">
                    <Ticket className="h-3.5 w-3.5" />
                    View Digital Ticket
                  </Link>
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => void handleDownloadPdf()}
                    className="cinema-btn-secondary"
                  >
                    {isDownloading ? (
                      <Spinner className="h-3.5 w-3.5" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    Download PDF
                  </button>
                </>
              )}

              {(booking.status === 'PENDING' || booking.status === 'PENDING_PAYMENT') && (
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
                  className="cinema-btn-danger"
                >
                  <XCircle className="h-3.5 w-3.5" />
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
