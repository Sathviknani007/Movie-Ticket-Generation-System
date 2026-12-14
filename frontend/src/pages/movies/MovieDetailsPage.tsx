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
import {
  formatCurrency,
  formatRuntime,
  formatShowDate,
  formatShowTime,
  toIsoDateString,
} from '../../utils/format';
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
  const [showAllDates, setShowAllDates] = useState<boolean>(false);
  const [movie, setMovie] = useState<Movie | null>(null);
  const [allShows, setAllShows] = useState<Show[]>([]);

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
      });
      setAllShows(data);
      const todayStr = toIsoDateString(new Date());
      if (data.length > 0 && !data.some((s) => s.showDate === todayStr)) {
        const sortedDates = Array.from(new Set(data.map((s) => s.showDate).filter(Boolean))).sort();
        if (sortedDates[0]) {
          setSelectedDate(sortedDates[0]);
          setShowAllDates(false);
        }
      }
    } catch (err) {
      setShowsError(extractApiError(err, 'Unable to load showtimes for this movie.').message);
    } finally {
      setIsLoadingShows(false);
    }
  }, [movieId, selectedLocation?.city, selectedLocation?.area]);

  useEffect(() => {
    void loadMovie();
  }, [loadMovie]);

  useEffect(() => {
    void loadShows();
  }, [loadShows]);

  const shows = useMemo(() => {
    if (showAllDates) return allShows;
    return allShows.filter((s) => !s.showDate || s.showDate === selectedDate);
  }, [allShows, selectedDate, showAllDates]);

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
      <div className="cinema-container space-y-8 py-6 sm:py-8">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cx-secondary transition-colors hover:text-cx-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to movies
          </Link>
        </div>

        {/* Two-Column Movie Details Layout */}
        {isLoadingMovie ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-80 lg:col-span-7" />
            <Skeleton className="h-80 lg:col-span-5" />
          </div>
        ) : movieError || !movie ? (
          <ErrorState
            title="Movie unavailable"
            message={movieError || 'We could not find this movie.'}
            onRetry={() => void loadMovie()}
          />
        ) : (
          <section className="cinema-card overflow-hidden p-5 sm:p-7">
            <div className="grid gap-8 lg:grid-cols-12">
              {/* LEFT: Poster + Movie Info + Cast */}
              <div className="space-y-6 lg:col-span-7">
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl border border-[rgba(120,170,220,0.2)] bg-cx-app">
                    {movie.posterUrl ? (
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-cx-muted">
                        <Film className="h-9 w-9" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof movie.rating === 'number' && movie.rating > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[rgba(120,170,220,0.2)] bg-cx-app px-2.5 py-0.5 font-mono text-xs text-cx-warning">
                          <Star className="h-3 w-3 fill-[#F3B64D] text-[#F3B64D]" />
                          {movie.rating.toFixed(1)}
                        </span>
                      )}
                      {movie.certification && (
                        <span className="rounded-lg border border-[rgba(120,170,220,0.18)] bg-cx-tertiary px-2.5 py-0.5 text-[11px] font-semibold text-cx-text">
                          {movie.certification}
                        </span>
                      )}
                      {movie.formats?.map((fmt) => (
                        <span
                          key={fmt}
                          className="rounded-lg border border-[rgba(120,170,220,0.16)] bg-cx-app px-2.5 py-0.5 text-[11px] text-cx-secondary"
                        >
                          {fmt}
                        </span>
                      ))}
                    </div>

                    <h1 className="font-heading text-2xl font-bold text-cx-text sm:text-3xl">
                      {movie.title}
                    </h1>

                    {movie.tagline && (
                      <p className="text-xs italic text-cx-blue-soft">{movie.tagline}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-cx-secondary">
                      {movie.releaseDate && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-cx-blue-electric" />
                          {formatShowDate(movie.releaseDate)}
                        </span>
                      )}
                      {movie.runtimeMinutes ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-cx-blue-electric" />
                          {formatRuntime(movie.runtimeMinutes)}
                        </span>
                      ) : null}
                      {(movie.language || movie.languages?.length) && (
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-cx-blue-electric" />
                          {movie.languages?.length ? movie.languages.join(', ') : movie.language}
                        </span>
                      )}
                    </div>

                    {movie.genres && movie.genres.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {movie.genres.map((genre) => (
                          <span
                            key={genre}
                            className="rounded-lg border border-[rgba(120,170,220,0.16)] bg-cx-tertiary px-2.5 py-0.5 text-[11px] font-medium text-cx-secondary"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-[rgba(255,255,255,0.07)] pt-4">
                  <h2 className="cx-label mb-2">Synopsis</h2>
                  <p className="text-xs leading-relaxed text-cx-secondary sm:text-sm">
                    {movie.overview || 'No synopsis available.'}
                  </p>
                </div>

                {movie.cast && movie.cast.length > 0 && (
                  <div className="border-t border-[rgba(255,255,255,0.07)] pt-4">
                    <h2 className="cx-label mb-3 flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-cx-blue-electric" />
                      Cast
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {movie.cast.slice(0, 8).map((member, index) => (
                        <div
                          key={member.id || `${member.name}-${index}`}
                          className="rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app px-3 py-1.5 text-xs"
                        >
                          <p className="font-semibold text-cx-text">{member.name}</p>
                          {(member.character || member.role) && (
                            <p className="text-[11px] text-cx-muted">
                              {member.character || member.role}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT: Backdrop Artwork & Booking Action */}
              <div className="flex flex-col justify-between space-y-5 lg:col-span-5">
                <div className="overflow-hidden rounded-xl border border-[rgba(120,170,220,0.18)] bg-cx-app">
                  {movie.backdropUrl || movie.posterUrl ? (
                    <img
                      src={movie.backdropUrl || movie.posterUrl}
                      alt={`${movie.title} backdrop`}
                      className="aspect-[16/10] w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] w-full items-center justify-center text-cx-muted">
                      <Film className="h-10 w-10" />
                    </div>
                  )}
                </div>

                <div className="cx-panel-tertiary space-y-3 p-4">
                  <p className="cx-label">Reserve Seats</p>
                  <p className="text-xs text-cx-secondary">
                    Choose your show date and theatre below to open the live auditorium seat map.
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <a href="#showtimes-schedule" className="cinema-btn-primary flex-1">
                      <Ticket className="h-4 w-4" />
                      Book Tickets
                    </a>
                    <Link to="/theatres" className="cinema-btn-secondary">
                      <MapPin className="h-3.5 w-3.5" />
                      Theatres
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Showtimes Section */}
        <section id="showtimes-schedule" className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 font-heading text-xl font-bold text-cx-text">
                <Ticket className="h-4 w-4 text-cx-blue-electric" />
                Theatres &amp; Showtimes
              </h2>
              <p className="mt-1 text-xs text-cx-secondary">
                {selectedLocation
                  ? `Showing venues in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}`
                  : 'Showing all available venues. Select a city to filter nearby theatres.'}
              </p>
            </div>
            <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
              <MapPin className="h-3.5 w-3.5 text-cx-blue-electric" />
              {selectedLocation ? selectedLocation.city : 'Select City'}
            </button>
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

          {isLoadingShows ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-36 w-full" />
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
                  <button
                    type="button"
                    onClick={openLocationModal}
                    className="cinema-btn-secondary"
                  >
                    Try Another City
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              {groupedByTheatre.map((group) => (
                <div key={group.theatreId} className="cinema-card p-5">
                  <div className="flex flex-col justify-between gap-3 border-b border-[rgba(255,255,255,0.07)] pb-4 sm:flex-row sm:items-start">
                    <div>
                      <h3 className="font-heading text-base font-bold text-cx-text">
                        {group.theatreName}
                      </h3>
                      {group.theatreAddress && (
                        <p className="mt-1 flex items-start gap-1.5 text-xs text-cx-secondary">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                          <span>{group.theatreAddress}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {typeof group.theatreDistanceKm === 'number' && (
                        <span className="rounded-lg border border-[rgba(120,170,220,0.16)] bg-cx-app px-2.5 py-0.5 font-mono text-[11px] text-cx-secondary">
                          {group.theatreDistanceKm.toFixed(1)} km
                        </span>
                      )}
                      {group.theatreFacilities?.slice(0, 3).map((facility) => (
                        <span
                          key={facility}
                          className="rounded-lg border border-[rgba(120,170,220,0.14)] bg-cx-app px-2.5 py-0.5 text-[11px] text-cx-muted"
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
                          className={`flex min-w-[132px] flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                            isHousefull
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
                          </span>
                          <span className="mt-1 text-[11px] font-medium text-cx-blue-soft">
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
