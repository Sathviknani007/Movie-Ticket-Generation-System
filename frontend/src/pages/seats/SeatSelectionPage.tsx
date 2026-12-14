import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Armchair,
  ArrowLeft,
  Clock,
  Film,
  MapPin,
  RefreshCw,
  Star,
  Ticket,
  X,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { showService } from '../../services/showService';
import { movieService } from '../../services/movieService';
import { bookingService } from '../../services/bookingService';
import { extractApiError } from '../../services/api';
import { useBookingContext } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import type { Movie, Seat, Show, ShowSeatLayout } from '../../types';
import { SeatMapGrid } from '../../components/seat/SeatMapGrid';
import { DateSelector } from '../../components/show/DateSelector';
import {
  formatCurrency,
  formatRuntime,
  formatShowDate,
  formatShowTime,
} from '../../utils/format';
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
  const [movieDetails, setMovieDetails] = useState<Movie | null>(null);
  const [siblingShows, setSiblingShows] = useState<Show[]>([]);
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
      let enrichedLayout = data;

      if ((!data.movieId || !data.theatreId) && typeof showService?.getShowById === 'function') {
        try {
          const showMeta = await showService.getShowById(showId);
          enrichedLayout = {
            ...data,
            movieId: data.movieId || showMeta.movieId,
            moviePosterUrl: data.moviePosterUrl || showMeta.moviePosterUrl,
            language: data.language || showMeta.language,
            theatreId: data.theatreId || showMeta.theatreId,
          };
        } catch {
          // Ignore optional metadata enrichment failure
        }
      }

      setLayout(enrichedLayout);
      setActiveShow(enrichedLayout);

      const availableIds = new Set(
        enrichedLayout.seats.filter((s) => s.status === 'AVAILABLE').map((s) => s.id),
      );
      setSelectedSeats((prev) => prev.filter((s) => availableIds.has(s.id)));

      if (enrichedLayout.movieId && typeof movieService?.getMovieById === 'function') {
        void movieService
          .getMovieById(enrichedLayout.movieId)
          .then((m) => setMovieDetails(m))
          .catch(() => setMovieDetails(null));
      }
      if (
        enrichedLayout.movieId &&
        enrichedLayout.theatreId &&
        enrichedLayout.showDate &&
        typeof showService?.getShows === 'function'
      ) {
        void showService
          .getShows({
            movieId: enrichedLayout.movieId,
            theatreId: enrichedLayout.theatreId,
            date: enrichedLayout.showDate,
          })
          .then((list) => setSiblingShows(list))
          .catch(() => setSiblingShows([]));
      }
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

  const handleRemoveSeat = (seatId: string) => {
    setSelectedSeats((prev) => prev.filter((s) => s.id !== seatId));
  };

  const handleDateChange = (newDate: string) => {
    if (!layout) return;
    navigate(`/shows?movieId=${encodeURIComponent(layout.movieId)}&theatreId=${encodeURIComponent(layout.theatreId)}&date=${encodeURIComponent(newDate)}`);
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

  const showtimeOptions = useMemo(() => {
    if (siblingShows.length > 0) {
      return [...siblingShows].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    if (!layout) return [];
    return [
      {
        id: layout.showId,
        movieId: layout.movieId,
        theatreId: layout.theatreId,
        theatreName: layout.theatreName,
        screenName: layout.screenName,
        showDate: layout.showDate,
        startTime: layout.startTime,
        status: 'SCHEDULED' as const,
      },
    ];
  }, [siblingShows, layout]);

  return (
    <MainLayout>
      <div className="cinema-container space-y-5 py-5 sm:py-7">
        {/* Compact Sub-bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={layout?.movieId ? `/movies/${layout.movieId}` : '/shows'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cx-secondary transition-colors hover:text-cx-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to showtimes
          </Link>

          <div className="flex items-center gap-3">
            {layout && (
              <span className="hidden font-mono text-[11px] text-cx-muted sm:inline">
                Max {layout.maxSeatsPerBooking} seats · {availableSeatsCount} available
              </span>
            )}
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
        </div>

        {/* Horizontal 7-Day Date Selector matching Cinematix Reference */}
        {layout && (
          <DateSelector selectedDate={layout.showDate} onChange={handleDateChange} />
        )}

        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-[480px] lg:col-span-6" />
            <Skeleton className="h-[480px] lg:col-span-6" />
          </div>
        ) : error || !layout ? (
          <ErrorState
            title="Unable to load seats"
            message={error || 'Show seating information is unavailable.'}
            onRetry={() => void fetchLayout()}
          />
        ) : (
          <>
            {conflictBanner && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[rgba(243,182,77,0.4)] bg-[rgba(243,182,77,0.1)] p-3.5 text-xs text-cx-text"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cx-warning" />
                <span>{conflictBanner}</span>
              </div>
            )}

            {/* CINEMATIX TWO-COLUMN SEAT BOOKING DASHBOARD */}
            <div className="grid gap-8 pt-2 lg:grid-cols-12 lg:items-start">
              {/* LEFT COLUMN (~48% -> 6 cols on 12-col grid with subtle divider) */}
              <div className="flex flex-col justify-between space-y-6 lg:col-span-6 lg:border-r lg:border-[rgba(120,170,220,0.12)] lg:pr-8">
                {/* 1. Movie Info + Poster */}
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-2xl border border-[rgba(120,170,220,0.2)] bg-cx-surface shadow-app sm:w-40">
                    {layout.moviePosterUrl || movieDetails?.posterUrl ? (
                      <img
                        src={layout.moviePosterUrl || movieDetails?.posterUrl}
                        alt={layout.movieTitle}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cx-muted">
                        <Film className="h-8 w-8" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    <h1 className="font-heading text-2xl font-bold text-cx-text sm:text-3xl">
                      {layout.movieTitle}
                    </h1>

                    <p className="text-xs text-cx-secondary">
                      <span>{formatShowDate(layout.showDate)}</span>
                      {movieDetails?.runtimeMinutes ? (
                        <span> · {formatRuntime(movieDetails.runtimeMinutes)}</span>
                      ) : null}
                      {layout.format ? <span> · {layout.format}</span> : null}
                      {layout.language ? <span> · {layout.language}</span> : null}
                    </p>

                    <p className="flex items-center gap-1.5 text-xs text-cx-secondary">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                      <span>
                        {layout.theatreName} · {layout.screenName}
                      </span>
                    </p>

                    {movieDetails?.overview && (
                      <p className="line-clamp-3 text-xs leading-relaxed text-cx-secondary">
                        {movieDetails.overview}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      {typeof movieDetails?.rating === 'number' && movieDetails.rating > 0 && (
                        <div>
                          <span className="block text-[10px] text-cx-muted">Rating</span>
                          <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-cx-text">
                            <Star className="h-3 w-3 fill-[#F3B64D] text-[#F3B64D]" />
                            {movieDetails.rating.toFixed(1)}/10
                          </span>
                        </div>
                      )}
                      {movieDetails?.genres && movieDetails.genres.length > 0 && (
                        <div>
                          <span className="block text-[10px] text-cx-muted">Genre</span>
                          <span className="text-xs font-medium text-cx-text">
                            {movieDetails.genres.slice(0, 2).join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. Selected Time Pills */}
                <div className="space-y-2.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-cx-secondary">
                    <Clock className="h-3.5 w-3.5 text-cx-blue-electric" />
                    <span>Selected Time</span>
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {showtimeOptions.map((show) => {
                      const isCurrent = show.id === layout.showId;
                      const isUnavailable =
                        show.status === 'HOUSEFULL' || show.status === 'CANCELLED';
                      return (
                        <button
                          key={show.id}
                          type="button"
                          disabled={isUnavailable || isCurrent}
                          onClick={() => {
                            if (!isCurrent) navigate(`/shows/${show.id}/seats`);
                          }}
                          className={`rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition-all ${
                            isCurrent
                              ? 'border-cx-focus bg-[#133A68] text-white shadow-blueGlow'
                              : isUnavailable
                                ? 'cursor-not-allowed border-[rgba(255,255,255,0.06)] bg-cx-surface/50 text-cx-disabled'
                                : 'border-[rgba(120,170,220,0.18)] bg-cx-surface text-cx-secondary hover:border-[rgba(70,160,245,0.38)] hover:text-cx-text'
                          }`}
                        >
                          {formatShowTime(show.startTime)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Selected Tickets Chips */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-xs font-medium text-cx-secondary">
                      <Ticket className="h-3.5 w-3.5 text-cx-blue-electric" />
                      <span>Selected Tickets</span>
                    </p>
                    <span className="font-mono text-xs text-cx-text">
                      {selectedSeats.length > 0
                        ? selectedSeats.map((s) => s.seatNumber).join(', ')
                        : `${selectedSeats.length} / ${layout.maxSeatsPerBooking}`}
                    </span>
                  </div>

                  {selectedSeats.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[rgba(120,170,220,0.18)] bg-cx-surface/60 px-4 py-5 text-center text-xs text-cx-muted">
                      Select available seats on the auditorium map to preview tickets.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {selectedSeats.map((seat) => (
                        <div
                          key={seat.id}
                          className="flex items-center justify-between rounded-xl border border-[rgba(120,170,220,0.16)] bg-cx-surface px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2 font-mono">
                            <span className="font-bold text-cx-text">{seat.rowLabel}</span>
                            <span className="text-[10px] text-cx-muted">row</span>
                            <span className="font-bold text-cx-text">
                              {String(seat.columnNumber).padStart(2, '0')}
                            </span>
                            <span className="text-[10px] text-cx-muted">seat</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-semibold text-cx-text">
                              {formatCurrency(seat.price, layout.currency || 'INR')}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSeat(seat.id)}
                              aria-label={`Remove seat ${seat.seatNumber}`}
                              className="rounded-full p-0.5 text-cx-muted transition-colors hover:bg-cx-tertiary hover:text-cx-text"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. Total & Primary Electric Blue CTA */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(120,170,220,0.14)] pt-4">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-cx-secondary">Total -</span>
                      <span className="font-heading text-2xl font-bold text-cx-text">
                        {formatCurrency(totalPrice, layout.currency || 'INR')}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-cx-muted">
                      {selectedSeats.length} seat{selectedSeats.length === 1 ? '' : 's'} selected ·
                      Taxes calculated at checkout
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={selectedSeats.length === 0 || isReserving}
                    onClick={() => void handleProceedToCheckout()}
                    className="cinema-btn-primary min-w-[170px] py-3"
                  >
                    {isReserving ? (
                      <>
                        <Spinner className="h-4 w-4 text-white" />
                        Reserving...
                      </>
                    ) : (
                      'Proceed to Checkout'
                    )}
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN (~52% -> 6 cols on 12-col grid): Screen + Interactive Seat Map */}
              <div className="lg:col-span-6">
                {layout.seats.length === 0 || availableSeatsCount === 0 ? (
                  <EmptyState
                    icon={<Armchair className="h-5 w-5" />}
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
                  <div className="rounded-2xl border border-[rgba(120,170,220,0.14)] bg-cx-surface/50 p-4 sm:p-6">
                    <SeatMapGrid
                      seats={layout.seats}
                      selectedSeatIds={selectedSeatIds}
                      currency={layout.currency || 'INR'}
                      onToggleSeat={handleToggleSeat}
                    />
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </MainLayout>
  );
}
