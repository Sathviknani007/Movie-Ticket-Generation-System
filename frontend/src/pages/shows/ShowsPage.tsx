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
import { formatCurrency, formatShowDate, formatShowTime, toIsoDateString } from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';

export function ShowsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedLocation, openLocationModal } = useLocationContext();

  const theatreIdParam = searchParams.get('theatreId') || undefined;
  const movieIdParam = searchParams.get('movieId') || undefined;

  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDateString(new Date()));
  const [theatre, setTheatre] = useState<Theatre | null>(null);
  const [shows, setShows] = useState<Show[]>([]);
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
          date: selectedDate,
        }),
        theatreIdParam ? theatreService.getTheatreById(theatreIdParam) : Promise.resolve(null),
      ]);
      setShows(showsRes);
      setTheatre(theatreRes);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load shows.').message);
    } finally {
      setIsLoading(false);
    }
  }, [theatreIdParam, movieIdParam, selectedLocation?.city, selectedLocation?.area, selectedDate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const groupedShows = useMemo(() => {
    const groups = new Map<string, { title: string; subtitle?: string; movieId: string; items: Show[] }>();
    for (const show of shows) {
      const key = `${show.movieId}::${show.theatreId}`;
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(show);
      } else {
        groups.set(key, {
          title: show.movieTitle || 'Featured Screening',
          subtitle: show.theatreName,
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
      <div className="cinema-container space-y-8 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-white">
              <Ticket className="h-7 w-7 text-cinema-accent" />
              {theatre ? theatre.name : 'Live Showtimes'}
            </h1>
            <p className="mt-1 text-sm text-cinema-muted">
              {theatre
                ? theatre.address
                : selectedLocation
                  ? `Showing schedules in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}`
                  : 'Select a date and showtime to pick your seats.'}
            </p>
          </div>
          {!theatre && (
            <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
              <MapPin className="h-4 w-4 text-cinema-accent" />
              {selectedLocation ? selectedLocation.city : 'Select City'}
            </button>
          )}
        </div>

        <DateSelector selectedDate={selectedDate} onChange={setSelectedDate} />

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : groupedShows.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-6 w-6" />}
            title="No shows scheduled"
            description={`No shows were found for ${formatShowDate(selectedDate)}. Try another date or theatre.`}
            action={
              <Link to="/" className="cinema-btn-secondary">
                Explore movies
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {groupedShows.map((group) => (
              <div key={`${group.movieId}-${group.subtitle}`} className="cinema-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cinema-border pb-3">
                  <div>
                    <Link
                      to={`/movies/${group.movieId}`}
                      className="inline-flex items-center gap-2 text-lg font-bold text-white hover:text-cinema-accent"
                    >
                      <Film className="h-4 w-4 text-cinema-accent" />
                      {group.title}
                    </Link>
                    {group.subtitle && (
                      <p className="mt-0.5 text-xs text-cinema-muted">{group.subtitle}</p>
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
                        className={`flex min-w-[126px] flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                          disabled
                            ? 'cursor-not-allowed border-zinc-800 bg-zinc-900/60 opacity-50'
                            : 'border-emerald-500/35 bg-cinema-elevated hover:border-cinema-accent hover:bg-cinema-accent-soft'
                        }`}
                      >
                        <span className="text-sm font-bold text-white">
                          {formatShowTime(show.startTime)}
                        </span>
                        <span className="mt-0.5 text-[11px] text-cinema-muted">
                          {show.screenName}
                          {show.format ? ` · ${show.format}` : ''}
                        </span>
                        <span className="mt-1 text-[11px] font-medium text-emerald-400">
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
