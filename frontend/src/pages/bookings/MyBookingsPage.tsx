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
      <div className="cinema-container space-y-8 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-white">
              <TicketIcon className="h-7 w-7 text-cinema-accent" />
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-cinema-muted">
              View your digital passes, download PDFs, and manage eligible cancellations.
            </p>
          </div>
          <Link to="/" className="cinema-btn-primary">
            Book New Tickets
          </Link>
        </div>

        {/* Tabs */}
        <div role="tablist" className="flex flex-wrap gap-2 border-b border-cinema-border pb-3">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-cinema-accent text-white'
                    : 'bg-cinema-surface text-cinema-muted hover:bg-cinema-elevated hover:text-white'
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
              <Skeleton key={idx} className="h-40 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadBookings()} />
        ) : filteredBookings.length === 0 ? (
          <EmptyState
            icon={<TicketIcon className="h-6 w-6" />}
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
                    <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-cinema-border bg-cinema-elevated">
                      {booking.moviePosterUrl ? (
                        <img
                          src={booking.moviePosterUrl}
                          alt={booking.movieTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-600">
                          <Film className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                            booking.status === 'CONFIRMED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : booking.status === 'PENDING_PAYMENT'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-red-500/20 text-red-300'
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span className="rounded-full border border-cinema-border px-2.5 py-0.5 text-[11px] text-zinc-300">
                          Payment: {booking.paymentStatus}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold text-white">{booking.movieTitle}</h2>

                      <p className="flex items-center gap-1.5 text-xs text-cinema-muted">
                        <MapPin className="h-3.5 w-3.5 text-cinema-accent" />
                        {booking.theatreName} · {booking.screenName}
                      </p>

                      <p className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-cinema-accent" />
                          {formatShowDate(booking.showDate)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-cinema-accent" />
                          {formatShowTime(booking.startTime)}
                        </span>
                        <span className="font-mono font-semibold text-white">
                          Seats: {booking.seats.map((s) => s.seatNumber).join(', ')}
                        </span>
                      </p>

                      <p className="text-xs text-cinema-muted">
                        Booking ID:{' '}
                        <span className="font-mono text-zinc-300">
                          {booking.bookingReference || booking.id}
                        </span>{' '}
                        · Total:{' '}
                        <strong className="text-white">
                          {formatCurrency(booking.totalAmount, booking.currency)}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <Link
                      to={`/bookings/${booking.id}`}
                      className="cinema-btn-secondary px-3.5 py-2 text-xs"
                    >
                      Details
                    </Link>

                    {isConfirmed && booking.ticketId && (
                      <>
                        <Link
                          to={`/tickets/${booking.ticketId}`}
                          className="cinema-btn-primary px-3.5 py-2 text-xs"
                        >
                          <TicketIcon className="h-3.5 w-3.5" />
                          View Ticket
                        </Link>
                        <button
                          type="button"
                          disabled={downloadingId === booking.id}
                          onClick={() => void handleDownloadPdf(booking)}
                          className="cinema-btn-secondary px-3.5 py-2 text-xs"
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

                    {booking.status === 'PENDING_PAYMENT' && (
                      <Link
                        to={`/checkout?bookingId=${encodeURIComponent(booking.id)}`}
                        className="cinema-btn-primary px-3.5 py-2 text-xs"
                      >
                        Resume Payment
                      </Link>
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => setBookingToCancel(booking)}
                        className="cinema-btn-ghost border border-red-500/30 px-3.5 py-2 text-xs text-red-400 hover:bg-red-500/10 hover:text-red-300"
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
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <span className="text-xs text-cinema-muted">
              Page {page + 1} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="cinema-btn-secondary px-3 py-2 text-xs"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Accessible Cancellation Modal */}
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
              <label htmlFor="cancel-reason" className="mb-1.5 block text-sm font-medium text-zinc-200">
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
                    <Spinner className="h-4 w-4 text-white" />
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
