import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, Film, MapPin, Ticket } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { showService } from '../../services/showService';
import { theatreService } from '../../services/theatreService';
import { extractApiError } from '../../services/api';
import { useLocationContext } from '../../context/LocationContext';
import type { Show, Theatre } from '../../types';
import { DateSelector } from '../../components/show/DateSelector';
import {
  formatCurrency,
  formatShowDate,
  formatShowTime,
  toIsoDateString,
} from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';

export function ShowsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedLocation, openLocationModal } = useLocationContext();

  const theatreIdParam = searchParams.get('theatreId') || undefined;
  const movieIdParam = searchParams.get('movieId') || undefined;

  const [selectedDate, setSelectedDate] = useState<string>(
    () => searchParams.get('date') || toIsoDateString(new Date()),
  );
  const [showAllDates, setShowAllDates] = useState<boolean>(false);
  const [theatre, setTheatre] = useState<Theatre | null>(null);
  const [allShows, setAllShows] = useState<Show[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [showsRes, theatreRes] = await Promise.all([
        showService.getShows({
          theatreId: theatreIdParam,
          movieId: movieIdParam,
          city: theatreIdParam ? undefined : selectedLocation?.city,
          area: theatreIdParam ? undefined : selectedLocation?.area,
        }),
        theatreIdParam ? theatreService.getTheatreById(theatreIdParam) : Promise.resolve(null),
      ]);
      setAllShows(showsRes);
      setTheatre(theatreRes);

      const requestedDate = searchParams.get('date');
      const targetDate = requestedDate || toIsoDateString(new Date());
      if (!requestedDate && showsRes.length > 0 && !showsRes.some((s) => s.showDate === targetDate)) {
        const sortedDates = Array.from(
          new Set(showsRes.map((s) => s.showDate).filter(Boolean)),
        ).sort();
        if (sortedDates[0]) {
          setSelectedDate(sortedDates[0]);
          setShowAllDates(false);
        }
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load shows.').message);
    } finally {
      setIsLoading(false);
    }
  }, [
    theatreIdParam,
    movieIdParam,
    selectedLocation?.city,
    selectedLocation?.area,
    searchParams,
  ]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const shows = useMemo(() => {
    if (showAllDates) return allShows;
    return allShows.filter((s) => !s.showDate || s.showDate === selectedDate);
  }, [allShows, selectedDate, showAllDates]);

  const groupedShows = useMemo(() => {
    const groups = new Map<
      string,
      { title: string; subtitle?: string; posterUrl?: string; movieId: string; items: Show[] }
    >();
    for (const show of shows) {
      const key = `${show.movieId}::${show.theatreId}`;
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(show);
      } else {
        groups.set(key, {
          title: show.movieTitle || 'Featured Screening',
          subtitle: show.theatreName,
          posterUrl: show.moviePosterUrl,
          movieId: show.movieId,
          items: [show],
        });
      }
    }
    return Array.from(groups.values()).map((g) => ({
      ...g,
      items: [...g.items].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }));
  }, [shows]);

  return (
    <MainLayout>
      <div className="cinema-container space-y-6 py-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 font-heading text-2xl font-bold text-cx-text sm:text-3xl">
              <Ticket className="h-6 w-6 text-cx-blue-electric" />
              {theatre ? theatre.name : 'Live Showtimes'}
            </h1>
            <p className="mt-1 text-xs text-cx-secondary">
              {theatre
                ? theatre.address
                : selectedLocation
                  ? `Showing schedules in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}`
                  : 'Select a date and showtime to pick your seats.'}
            </p>
          </div>
          {!theatre && (
            <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
              <MapPin className="h-3.5 w-3.5 text-cx-blue-electric" />
              {selectedLocation ? selectedLocation.city : 'Select City'}
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <DateSelector
              selectedDate={selectedDate}
              onChange={(d) => {
                setSelectedDate(d);
                setShowAllDates(false);
              }}
            />
          </div>
          {allShows.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllDates((prev) => !prev)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                showAllDates
                  ? 'border-cx-focus bg-cx-action text-white shadow-blueGlow'
                  : 'border-[rgba(120,170,220,0.16)] bg-cx-surface text-cx-secondary hover:text-cx-text'
              }`}
            >
              All Upcoming ({allShows.length})
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-36 w-full" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : groupedShows.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-5 w-5" />}
            title="No shows scheduled"
            description={`No shows were found for ${formatShowDate(selectedDate)}. Try another date or theatre.`}
            action={
              <Link to="/" className="cinema-btn-secondary">
                Explore Movies
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {groupedShows.map((group) => (
              <div key={`${group.movieId}-${group.subtitle}`} className="cinema-card p-5">
                <div className="flex items-center gap-4 border-b border-[rgba(255,255,255,0.07)] pb-4">
                  <div className="h-16 w-11 shrink-0 overflow-hidden rounded-lg border border-[rgba(120,170,220,0.16)] bg-cx-app">
                    {group.posterUrl ? (
                      <img
                        src={group.posterUrl}
                        alt={group.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cx-muted">
                        <Film className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                  <div>
                    <Link
                      to={`/movies/${group.movieId}`}
                      className="font-heading text-lg font-bold text-cx-text transition-colors hover:text-cx-blue-soft"
                    >
                      {group.title}
                    </Link>
                    {group.subtitle && (
                      <p className="text-xs text-cx-secondary">{group.subtitle}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  {group.items.map((show) => {
                    const disabled =
                      show.status === 'HOUSEFULL' ||
                      show.status === 'CANCELLED' ||
                      show.availableSeatsCount === 0;
                    return (
                      <button
                        key={show.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => navigate(`/shows/${show.id}/seats`)}
                        className={`flex min-w-[132px] flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                          disabled
                            ? 'cursor-not-allowed border-[rgba(255,255,255,0.06)] bg-cx-app/50 opacity-45'
                            : 'border-[rgba(120,170,220,0.2)] bg-cx-app hover:border-cx-focus hover:bg-[#133A68] hover:shadow-blueGlow'
                        }`}
                      >
                        <span className="font-mono text-sm font-semibold text-cx-text">
                          {formatShowTime(show.startTime)}
                        </span>
                        <span className="mt-0.5 text-[11px] text-cx-secondary">
                          {show.screenName}
                          {show.format ? ` · ${show.format}` : ''}
                          {show.language ? ` · ${show.language}` : ''}
                        </span>
                        <span className="mt-1 text-[11px] font-medium text-cx-blue-soft">
                          {disabled
                            ? show.status === 'CANCELLED'
                              ? 'Cancelled'
                              : 'Housefull'
                            : typeof show.minPrice === 'number'
                              ? `From ${formatCurrency(show.minPrice, show.currency)}`
                              : 'Select seats'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
