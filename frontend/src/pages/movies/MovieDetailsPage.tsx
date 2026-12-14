import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Film,
  Globe,
  MapPin,
  Star,
  Ticket,
  Users,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { movieService } from '../../services/movieService';
import { showService } from '../../services/showService';
import { extractApiError } from '../../services/api';
import { useLocationContext } from '../../context/LocationContext';
import type { Movie, Show } from '../../types';
import { formatCurrency, formatRuntime, formatShowDate, formatShowTime, toIsoDateString } from '../../utils/format';
import { DateSelector } from '../../components/show/DateSelector';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';

interface TheatreShowGroup {
  theatreId: string;
  theatreName: string;
  theatreAddress?: string;
  theatreCity?: string;
  theatreArea?: string;
  theatreDistanceKm?: number;
  theatreFacilities?: string[];
  shows: Show[];
}

export function MovieDetailsPage() {
  const { movieId } = useParams<{ movieId: string }>();
  const navigate = useNavigate();
  const { selectedLocation, openLocationModal } = useLocationContext();

  const [selectedDate, setSelectedDate] = useState<string>(() => toIsoDateString(new Date()));
  const [movie, setMovie] = useState<Movie | null>(null);
  const [shows, setShows] = useState<Show[]>([]);

  const [isLoadingMovie, setIsLoadingMovie] = useState(true);
  const [movieError, setMovieError] = useState<string | null>(null);

  const [isLoadingShows, setIsLoadingShows] = useState(true);
  const [showsError, setShowsError] = useState<string | null>(null);

  const loadMovie = useCallback(async () => {
    if (!movieId) return;
    setIsLoadingMovie(true);
    setMovieError(null);
    try {
      const data = await movieService.getMovieById(movieId);
      setMovie(data);
    } catch (err) {
      setMovieError(extractApiError(err, 'Unable to load movie details.').message);
    } finally {
      setIsLoadingMovie(false);
    }
  }, [movieId]);

  const loadShows = useCallback(async () => {
    if (!movieId) return;
    setIsLoadingShows(true);
    setShowsError(null);
    try {
      const data = await showService.getShows({
        movieId,
        city: selectedLocation?.city,
        area: selectedLocation?.area,
        date: selectedDate,
      });
      setShows(data);
    } catch (err) {
      setShowsError(extractApiError(err, 'Unable to load showtimes for this movie.').message);
    } finally {
      setIsLoadingShows(false);
    }
  }, [movieId, selectedLocation?.city, selectedLocation?.area, selectedDate]);

  useEffect(() => {
    void loadMovie();
  }, [loadMovie]);

  useEffect(() => {
    void loadShows();
  }, [loadShows]);

  const groupedByTheatre = useMemo<TheatreShowGroup[]>(() => {
    const map = new Map<string, TheatreShowGroup>();
    for (const show of shows) {
      const existing = map.get(show.theatreId);
      if (existing) {
        existing.shows.push(show);
      } else {
        map.set(show.theatreId, {
          theatreId: show.theatreId,
          theatreName: show.theatreName,
          theatreAddress: show.theatreAddress,
          theatreCity: show.theatreCity,
          theatreArea: show.theatreArea,
          theatreDistanceKm: show.theatreDistanceKm,
          theatreFacilities: show.theatreFacilities,
          shows: [show],
        });
      }
    }
    return Array.from(map.values()).map((group) => ({
      ...group,
      shows: [...group.shows].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    }));
  }, [shows]);

  return (
    <MainLayout>
      <div className="cinema-container space-y-10 py-8">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cinema-muted hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to movies
          </Link>
        </div>

        {/* Movie Header */}
        {isLoadingMovie ? (
          <div className="grid gap-8 lg:grid-cols-12">
            <Skeleton className="aspect-[2/3] w-full rounded-2xl lg:col-span-3" />
            <div className="space-y-4 lg:col-span-9">
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-28 w-full" />
            </div>
          </div>
        ) : movieError || !movie ? (
          <ErrorState
            title="Movie unavailable"
            message={movieError || 'We could not find this movie.'}
            onRetry={() => void loadMovie()}
          />
        ) : (
          <section className="relative overflow-hidden rounded-3xl border border-cinema-border bg-cinema-surface p-6 shadow-card sm:p-8">
            {(movie.backdropUrl || movie.posterUrl) && (
              <div className="pointer-events-none absolute inset-0">
                <img
                  src={movie.backdropUrl || movie.posterUrl}
                  alt=""
                  className="h-full w-full object-cover opacity-20"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-cinema-bg via-cinema-bg/95 to-cinema-bg/65" />
              </div>
            )}

            <div className="relative z-10 grid gap-8 md:grid-cols-12">
              <div className="md:col-span-4 lg:col-span-3">
                <div className="aspect-[2/3] overflow-hidden rounded-2xl border border-white/10 bg-cinema-elevated shadow-card">
                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-600">
                      <Film className="h-12 w-12" />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-5 md:col-span-8 lg:col-span-9">
                <div className="flex flex-wrap items-center gap-2.5">
                  {typeof movie.rating === 'number' && movie.rating > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-3 py-1 text-xs font-bold text-white">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {movie.rating.toFixed(1)} / 10
                    </span>
                  )}
                  {movie.certification && (
                    <span className="rounded-full border border-cinema-border bg-cinema-elevated px-3 py-1 text-xs font-semibold text-zinc-200">
                      {movie.certification}
                    </span>
                  )}
                  {movie.formats?.map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-full border border-cinema-border bg-cinema-elevated px-3 py-1 text-xs font-medium text-zinc-300"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>

                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {movie.title}
                  </h1>
                  {movie.tagline && (
                    <p className="mt-1 text-sm italic text-cinema-muted">{movie.tagline}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-5 text-sm text-zinc-300">
                  {movie.releaseDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-cinema-accent" />
                      {formatShowDate(movie.releaseDate)}
                    </span>
                  )}
                  {movie.runtimeMinutes ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-cinema-accent" />
                      {formatRuntime(movie.runtimeMinutes)}
                    </span>
                  ) : null}
                  {(movie.language || movie.languages?.length) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="h-4 w-4 text-cinema-accent" />
                      {movie.languages?.length ? movie.languages.join(', ') : movie.language}
                    </span>
                  )}
                </div>

                {movie.genres && movie.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {movie.genres.map((genre) => (
                      <span
                        key={genre}
                        className="rounded-lg border border-cinema-border bg-cinema-elevated px-3 py-1 text-xs font-medium text-zinc-200"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-cinema-muted">
                    Synopsis
                  </h2>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-300">
                    {movie.overview || 'No synopsis available.'}
                  </p>
                </div>

                {movie.cast && movie.cast.length > 0 && (
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-cinema-muted">
                      <Users className="h-4 w-4 text-cinema-accent" />
                      Cast & Crew
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-3">
                      {movie.cast.slice(0, 8).map((member, index) => (
                        <div
                          key={member.id || `${member.name}-${index}`}
                          className="rounded-xl border border-cinema-border bg-cinema-elevated px-3.5 py-2 text-xs"
                        >
                          <p className="font-semibold text-white">{member.name}</p>
                          {(member.character || member.role) && (
                            <p className="text-cinema-muted">{member.character || member.role}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Showtimes Section */}
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white">
                <Ticket className="h-5 w-5 text-cinema-accent" />
                Theatres & Showtimes
              </h2>
              <p className="mt-1 text-sm text-cinema-muted">
                {selectedLocation
                  ? `Showing venues in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}`
                  : 'Showing all available venues. Select a city to filter nearby theatres.'}
              </p>
            </div>
            <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
              <MapPin className="h-4 w-4 text-cinema-accent" />
              {selectedLocation ? selectedLocation.city : 'Select City'}
            </button>
          </div>

          <DateSelector selectedDate={selectedDate} onChange={setSelectedDate} />

          {isLoadingShows ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-36 w-full rounded-2xl" />
              ))}
            </div>
          ) : showsError ? (
            <ErrorState message={showsError} onRetry={() => void loadShows()} />
          ) : groupedByTheatre.length === 0 ? (
            <EmptyState
              title="No showtimes available"
              description={
                selectedLocation
                  ? `There are no scheduled shows for this movie in ${selectedLocation.city} on ${formatShowDate(selectedDate)}.`
                  : `There are no scheduled shows for this movie on ${formatShowDate(selectedDate)}.`
              }
              action={
                selectedLocation ? (
                  <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
                    Try another city
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {groupedByTheatre.map((group) => (
                <div key={group.theatreId} className="cinema-card p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-3 border-b border-cinema-border pb-4 sm:flex-row sm:items-start">
                    <div>
                      <h3 className="text-lg font-bold text-white">{group.theatreName}</h3>
                      {group.theatreAddress && (
                        <p className="mt-1 flex items-start gap-1.5 text-xs text-cinema-muted">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                          <span>{group.theatreAddress}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof group.theatreDistanceKm === 'number' && (
                        <span className="rounded-lg border border-cinema-border bg-cinema-elevated px-2.5 py-1 text-xs text-zinc-300">
                          {group.theatreDistanceKm.toFixed(1)} km away
                        </span>
                      )}
                      {group.theatreFacilities?.slice(0, 3).map((facility) => (
                        <span
                          key={facility}
                          className="rounded-lg border border-cinema-border bg-cinema-elevated px-2.5 py-1 text-xs text-zinc-300"
                        >
                          {facility}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3">
                    {group.shows.map((show) => {
                      const isHousefull =
                        show.status === 'HOUSEFULL' ||
                        show.status === 'CANCELLED' ||
                        show.availableSeatsCount === 0;
                      return (
                        <button
                          key={show.id}
                          type="button"
                          disabled={isHousefull}
                          onClick={() => navigate(`/shows/${show.id}/seats`)}
                          className={`group flex min-w-[126px] flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                            isHousefull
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
                            {isHousefull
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
        </section>
      </div>
    </MainLayout>
  );
}
