import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Armchair,
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { showService } from '../../services/showService';
import { bookingService } from '../../services/bookingService';
import { extractApiError } from '../../services/api';
import { useBookingContext } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import type { Seat, ShowSeatLayout } from '../../types';
import { SeatMapGrid } from '../../components/seat/SeatMapGrid';
import { formatCurrency, formatShowDate, formatShowTime } from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

export function SeatSelectionPage() {
  const { showId } = useParams<{ showId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    selectedSeats,
    setSelectedSeats,
    setActiveShow,
    setCurrentBooking,
    resetForShow,
  } = useBookingContext();

  const [layout, setLayout] = useState<ShowSeatLayout | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [isReserving, setIsReserving] = useState(false);

  const fetchLayout = useCallback(async () => {
    if (!showId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await showService.getShowSeats(showId);
      setLayout(data);
      setActiveShow(data);

      // Keep only seats that remain AVAILABLE in the refreshed layout
      const availableIds = new Set(
        data.seats.filter((s) => s.status === 'AVAILABLE').map((s) => s.id),
      );
      setSelectedSeats((prev) => prev.filter((s) => availableIds.has(s.id)));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load seating layout for this show.').message);
    } finally {
      setIsLoading(false);
    }
  }, [showId, setActiveShow, setSelectedSeats]);

  useEffect(() => {
    if (!showId) return;
    resetForShow(showId);
    void fetchLayout();
  }, [showId, resetForShow, fetchLayout]);

  const selectedSeatIds = useMemo(
    () => new Set(selectedSeats.map((s) => s.id)),
    [selectedSeats],
  );

  const totalPrice = useMemo(
    () => selectedSeats.reduce((sum, seat) => sum + Number(seat.price || 0), 0),
    [selectedSeats],
  );

  const availableSeatsCount = useMemo(
    () => (layout ? layout.seats.filter((s) => s.status === 'AVAILABLE').length : 0),
    [layout],
  );

  const handleToggleSeat = (seat: Seat) => {
    if (seat.status !== 'AVAILABLE') return;
    setConflictBanner(null);

    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.id === seat.id);
      if (exists) {
        return prev.filter((s) => s.id !== seat.id);
      }

      const maxAllowed = layout?.maxSeatsPerBooking || 6;
      if (prev.length >= maxAllowed) {
        showToast(`You can select up to ${maxAllowed} seats per booking.`, 'warning');
        return prev;
      }

      return [...prev, seat].sort((a, b) => a.seatNumber.localeCompare(b.seatNumber));
    });
  };

  const handleProceedToCheckout = async () => {
    if (!layout || selectedSeats.length === 0) return;

    setIsReserving(true);
    setConflictBanner(null);

    try {
      const booking = await bookingService.createBooking({
        showId: layout.showId,
        seatIds: selectedSeats.map((s) => s.id),
      });
      setCurrentBooking(booking);
      navigate(`/checkout?bookingId=${encodeURIComponent(booking.id)}`);
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to reserve your selected seats.');
      if (apiErr.status === 409 || apiErr.status === 400) {
        setConflictBanner(
          apiErr.message ||
            'One or more selected seats were just reserved or booked by another customer. Seat map refreshed.',
        );
        showToast('Seat availability changed. Please select from available seats.', 'warning');
        await fetchLayout();
      } else {
        showToast(apiErr.message, 'error');
      }
    } finally {
      setIsReserving(false);
    }
  };

  return (
    <MainLayout>
      <div className="cinema-container space-y-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to={layout?.movieId ? `/movies/${layout.movieId}` : '/shows'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cinema-muted hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to showtimes
          </Link>

          <button
            type="button"
            onClick={() => void fetchLayout()}
            disabled={isLoading}
            className="cinema-btn-ghost text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh seats
          </button>
        </div>

        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-[460px] rounded-2xl lg:col-span-8" />
            <Skeleton className="h-80 rounded-2xl lg:col-span-4" />
          </div>
        ) : error || !layout ? (
          <ErrorState
            title="Unable to load seats"
            message={error || 'Show seating information is unavailable.'}
            onRetry={() => void fetchLayout()}
          />
        ) : (
          <>
            {/* Show Header */}
            <div className="cinema-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-xl font-bold text-white sm:text-2xl">{layout.movieTitle}</h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-cinema-muted sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-cinema-accent" />
                    {layout.theatreName} · {layout.screenName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-cinema-accent" />
                    {formatShowDate(layout.showDate)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-cinema-accent" />
                    {formatShowTime(layout.startTime)}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-cinema-border bg-cinema-elevated px-3.5 py-2 text-xs text-zinc-300">
                Max {layout.maxSeatsPerBooking} seats per booking · {availableSeatsCount} available
              </div>
            </div>

            {conflictBanner && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <span>{conflictBanner}</span>
              </div>
            )}

            {layout.seats.length === 0 || availableSeatsCount === 0 ? (
              <EmptyState
                icon={<Armchair className="h-6 w-6" />}
                title="No available seats"
                description="All seats for this showtime are currently booked or unavailable."
                action={
                  <Link
                    to={layout.movieId ? `/movies/${layout.movieId}` : '/shows'}
                    className="cinema-btn-secondary"
                  >
                    Choose another showtime
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                {/* Interactive Seat Grid */}
                <div className="cinema-card p-5 sm:p-8 lg:col-span-8">
                  <SeatMapGrid
                    seats={layout.seats}
                    selectedSeatIds={selectedSeatIds}
                    currency={layout.currency || 'INR'}
                    onToggleSeat={handleToggleSeat}
                  />
                </div>

                {/* Booking Summary Sidebar */}
                <aside className="cinema-card sticky top-24 space-y-5 p-6 lg:col-span-4">
                  <div className="flex items-center justify-between border-b border-cinema-border pb-4">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                      <Ticket className="h-5 w-5 text-cinema-accent" />
                      Booking Summary
                    </h2>
                    <span className="rounded-full bg-cinema-elevated px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
                      {selectedSeats.length} / {layout.maxSeatsPerBooking}
                    </span>
                  </div>

                  {selectedSeats.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-cinema-border bg-cinema-elevated/50 px-4 py-8 text-center text-sm text-cinema-muted">
                      Select available seats from the auditorium map to calculate your total.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-cinema-muted">
                          Selected Seats
                        </p>
                        <p className="mt-1 font-mono text-sm font-bold text-white">
                          {selectedSeats.map((s) => s.seatNumber).join(', ')}
                        </p>
                      </div>

                      <div className="space-y-2 border-t border-cinema-border pt-3">
                        {selectedSeats.map((seat) => (
                          <div
                            key={seat.id}
                            className="flex items-center justify-between text-sm text-zinc-300"
                          >
                            <span>
                              <span className="font-mono font-semibold text-white">
                                {seat.seatNumber}
                              </span>{' '}
                              <span className="text-xs text-cinema-muted">({seat.category})</span>
                            </span>
                            <span className="font-medium text-white">
                              {formatCurrency(seat.price, layout.currency || 'INR')}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between border-t border-cinema-border pt-4">
                        <span className="text-sm font-semibold text-zinc-300">Subtotal</span>
                        <span className="text-xl font-extrabold text-white">
                          {formatCurrency(totalPrice, layout.currency || 'INR')}
                        </span>
                      </div>
                      <p className="text-[11px] text-cinema-muted">
                        Final taxes and convenience fees are calculated by the server at checkout.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={selectedSeats.length === 0 || isReserving}
                    onClick={() => void handleProceedToCheckout()}
                    className="cinema-btn-primary w-full py-3"
                  >
                    {isReserving ? (
                      <>
                        <Spinner className="h-4 w-4 text-white" />
                        Reserving seats...
                      </>
                    ) : (
                      'Proceed to Checkout'
                    )}
                  </button>
                </aside>
              </div>
            )}
          </>
        )}
      </div>
    </MainLayout>
  );
}
