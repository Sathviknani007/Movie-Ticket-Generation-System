import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Film,
  MapPin,
  Ticket as TicketIcon,
  XCircle,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { bookingService } from '../../services/bookingService';
import { ticketService } from '../../services/ticketService';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { Booking } from '../../types';
import { formatCurrency, formatShowDate, formatShowTime } from '../../utils/format';
import { Modal } from '../../components/common/Modal';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

type BookingTab = 'UPCOMING' | 'PAST' | 'CANCELLED';

function isUpcomingShow(booking: Booking): boolean {
  const showDateTime = new Date(
    booking.startTime.includes('T')
      ? booking.startTime
      : `${booking.showDate}T${booking.startTime}`,
  );
  if (Number.isNaN(showDateTime.getTime())) {
    return booking.showDate >= new Date().toISOString().slice(0, 10);
  }
  return showDateTime.getTime() >= Date.now();
}

export function MyBookingsPage() {
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<BookingTab>('UPCOMING');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await bookingService.getMyBookings({ page, size: 10 });
      setBookings(result.items);
      setTotalPages(Math.max(1, result.totalPages));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your booking history.').message);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (activeTab === 'CANCELLED') {
        return b.status === 'CANCELLED' || b.status === 'EXPIRED' || b.status === 'FAILED';
      }
      if (b.status === 'CANCELLED' || b.status === 'EXPIRED' || b.status === 'FAILED') {
        return false;
      }
      return activeTab === 'UPCOMING' ? isUpcomingShow(b) : !isUpcomingShow(b);
    });
  }, [bookings, activeTab]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setIsCancelling(true);
    try {
      const updated = await bookingService.cancelBooking(
        bookingToCancel.id,
        cancelReason.trim() || undefined,
      );
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      showToast('Booking cancelled successfully.', 'success');
      setBookingToCancel(null);
      setCancelReason('');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to cancel booking.').message, 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDownloadPdf = async (booking: Booking) => {
    if (!booking.ticketId) return;
    setDownloadingId(booking.id);
    try {
      await ticketService.downloadTicketPdf(
        booking.ticketId,
        `CineVault-Ticket-${booking.ticketId}.pdf`,
      );
      showToast('Ticket PDF downloaded.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Unable to download ticket PDF.').message, 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const tabs: Array<{ key: BookingTab; label: string }> = [
    { key: 'UPCOMING', label: 'Upcoming Bookings' },
    { key: 'PAST', label: 'Past Bookings' },
    { key: 'CANCELLED', label: 'Cancelled & Expired' },
  ];

  return (
    <MainLayout>
      <div className="cinema-container space-y-6 py-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 font-heading text-2xl font-bold text-cx-text sm:text-3xl">
              <TicketIcon className="h-6 w-6 text-cx-blue-electric" />
              My Bookings
            </h1>
            <p className="mt-1 text-xs text-cx-secondary">
              View your digital passes, download PDFs, and manage eligible cancellations.
            </p>
          </div>
          <Link to="/" className="cinema-btn-primary">
            Book New Tickets
          </Link>
        </div>

        {/* Tabs */}
        <div role="tablist" className="flex flex-wrap gap-2 border-b border-[rgba(255,255,255,0.07)] pb-3">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'border-cx-focus bg-cx-action text-white shadow-blueGlow'
                    : 'border-[rgba(120,170,220,0.16)] bg-cx-surface text-cx-secondary hover:border-[rgba(70,160,245,0.35)] hover:text-cx-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-40 w-full" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadBookings()} />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={<TicketIcon className="h-5 w-5" />}
            title={`No ${activeTab.toLowerCase()} bookings`}
            description={
              activeTab === 'UPCOMING'
                ? 'You have no upcoming movie bookings yet. Explore movies to reserve seats.'
                : `No bookings found in the ${activeTab.toLowerCase()} category.`
            }
            action={
              activeTab === 'UPCOMING' ? (
                <Link to="/" className="cinema-btn-primary">
                  Browse Movies
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const isConfirmed = booking.status === 'CONFIRMED';
              const canCancel = Boolean(booking.cancellable) && isConfirmed;

              return (
                <article
                  key={booking.id}
                  className="cinema-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex gap-4">
                    <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-[rgba(120,170,220,0.18)] bg-cx-app">
                      {booking.moviePosterUrl ? (
                        <img
                          src={booking.moviePosterUrl}
                          alt={booking.movieTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-cx-muted">
                          <Film className="h-5 w-5" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            booking.status === 'CONFIRMED'
                              ? 'border-[rgba(54,201,143,0.4)] bg-[rgba(54,201,143,0.12)] text-cx-success'
                              : booking.status === 'PENDING' || booking.status === 'PENDING_PAYMENT'
                                ? 'border-[rgba(243,182,77,0.4)] bg-[rgba(243,182,77,0.12)] text-cx-warning'
                                : 'border-[rgba(240,106,117,0.4)] bg-[rgba(240,106,117,0.12)] text-cx-error'
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span className="rounded-full border border-[rgba(120,170,220,0.16)] bg-cx-app px-2.5 py-0.5 font-mono text-[10px] text-cx-secondary">
                          Payment: {booking.paymentStatus}
                        </span>
                      </div>

                      <h2 className="font-heading text-lg font-bold text-cx-text">
                        {booking.movieTitle}
                      </h2>

                      <p className="flex items-center gap-1.5 text-xs text-cx-secondary">
                        <MapPin className="h-3.5 w-3.5 text-cx-blue-electric" />
                        {booking.theatreName} · {booking.screenName}
                      </p>

                      <p className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-cx-secondary">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-cx-blue-electric" />
                          {formatShowDate(booking.showDate)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-cx-blue-electric" />
                          {formatShowTime(booking.startTime)}
                        </span>
                        <span className="font-semibold text-cx-text">
                          Seats: {booking.seats.map((s) => s.seatNumber).join(', ')}
                        </span>
                      </p>

                      <p className="font-mono text-[11px] text-cx-muted">
                        Booking ID:{' '}
                        <span className="text-cx-secondary">
                          {booking.bookingReference || booking.id}
                        </span>{' '}
                        · Total:{' '}
                        <strong className="text-cx-text">
                          {formatCurrency(booking.totalAmount, booking.currency)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <Link
                      to={`/bookings/${booking.id}`}
                      className="cinema-btn-secondary px-3.5 py-1.5 text-xs"
                    >
                      View Details
                    </Link>

                    {isConfirmed && booking.ticketId && (
                      <>
                        <Link
                          to={`/tickets/${booking.ticketId}`}
                          className="cinema-btn-primary px-3.5 py-1.5 text-xs"
                        >
                          <TicketIcon className="h-3.5 w-3.5" />
                          View Ticket
                        </Link>
                        <button
                          type="button"
                          disabled={downloadingId === booking.id}
                          onClick={() => void handleDownloadPdf(booking)}
                          className="cinema-btn-secondary px-3.5 py-1.5 text-xs"
                        >
                          {downloadingId === booking.id ? (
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
                        className="cinema-btn-primary px-3.5 py-1.5 text-xs"
                      >
                        Resume Payment
                      </Link>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setBookingToCancel(booking)}
                        className="cinema-btn-danger px-3.5 py-1.5 text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="cinema-btn-secondary px-3 py-2 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <span className="font-mono text-xs text-cx-secondary">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="cinema-btn-secondary px-3 py-2 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <Modal
          isOpen={Boolean(bookingToCancel)}
          onClose={() => {
            if (!isCancelling) {
              setBookingToCancel(null);
              setCancelReason('');
            }
          }}
          title="Cancel Booking"
          description={
            bookingToCancel
              ? `Are you sure you want to cancel your booking for ${bookingToCancel.movieTitle}?`
              : undefined
          }
        >
          <div className="space-y-4">
            <div>
              <label htmlFor="cancel-reason" className="cx-label mb-2 block text-[10px]">
                Reason for cancellation (optional)
              </label>
              <textarea
                id="cancel-reason"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Change of plans..."
                className="cinema-input"
              />
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => {
                  setBookingToCancel(null);
                  setCancelReason('');
                }}
                className="cinema-btn-secondary"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void handleConfirmCancel()}
                className="cinema-btn-primary"
              >
                {isCancelling ? (
                  <>
                    <Spinner className="h-3.5 w-3.5 text-white" />
                    Cancelling...
                  </>
                ) : (
                  'Confirm Cancellation'
                )}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </MainLayout>
  );
}
