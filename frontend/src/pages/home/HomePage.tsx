import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, ChevronRight, Clapperboard, Flame, MapPin, Sparkles, TrendingUp } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { movieService } from '../../services/movieService';
import { theatreService } from '../../services/theatreService';
import { extractApiError } from '../../services/api';
import { useLocationContext } from '../../context/LocationContext';
import type { Movie, Theatre } from '../../types';
import { HeroBanner } from '../../components/movie/HeroBanner';
import { MovieCard } from '../../components/movie/MovieCard';
import { MovieSearchBar } from '../../components/movie/MovieSearchBar';
import { MovieRowSkeleton, Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';

interface MovieSectionProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  movies: Movie[];
  isLoading: boolean;
  error: string | null;
  emptyTitle: string;
  emptyDescription: string;
  onRetry: () => void;
}

function MovieSection({
  id,
  title,
  icon,
  movies,
  isLoading,
  error,
  emptyTitle,
  emptyDescription,
  onRetry,
}: MovieSectionProps) {
  return (
    <section id={id} className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white sm:text-2xl">
          {icon}
          <span>{title}</span>
        </h2>
        {movies.length > 0 && (
          <span className="text-xs font-medium text-cinema-muted">{movies.length} titles</span>
        )}
      </div>

      {isLoading ? (
        <MovieRowSkeleton count={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : movies.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </section>
  );
}

export function HomePage() {
  const [searchParams] = useSearchParams();
  const focusSearch = searchParams.get('focusSearch') === '1';

  const { selectedLocation, openLocationModal } = useLocationContext();

  const [trending, setTrending] = useState<Movie[]>([]);
  const [popular, setPopular] = useState<Movie[]>([]);
  const [nowShowing, setNowShowing] = useState<Movie[]>([]);
  const [upcoming, setUpcoming] = useState<Movie[]>([]);
  const [theatres, setTheatres] = useState<Theatre[]>([]);

  const [isLoadingMovies, setIsLoadingMovies] = useState(true);
  const [moviesError, setMoviesError] = useState<string | null>(null);

  const [isLoadingTheatres, setIsLoadingTheatres] = useState(false);
  const [theatresError, setTheatresError] = useState<string | null>(null);

  const loadMovies = useCallback(async () => {
    setIsLoadingMovies(true);
    setMoviesError(null);
    try {
      const city = selectedLocation?.city;
      const [trendingRes, popularRes, nowRes, upcomingRes] = await Promise.all([
        movieService.getTrending(city),
        movieService.getPopular(city),
        movieService.getMovies({ status: 'NOW_SHOWING', city, area: selectedLocation?.area }),
        movieService.getMovies({ status: 'UPCOMING', city }),
      ]);
      setTrending(trendingRes);
      setPopular(popularRes);
      setNowShowing(nowRes);
      setUpcoming(upcomingRes);
    } catch (err) {
      setMoviesError(extractApiError(err, 'Unable to load movies right now.').message);
    } finally {
      setIsLoadingMovies(false);
    }
  }, [selectedLocation?.city, selectedLocation?.area]);

  const loadTheatresForLocation = useCallback(async () => {
    if (!selectedLocation?.city) {
      setTheatres([]);
      setTheatresError(null);
      return;
    }
    setIsLoadingTheatres(true);
    setTheatresError(null);
    try {
      const list = await theatreService.getTheatres({
        city: selectedLocation.city,
        area: selectedLocation.area,
        size: 6,
      });
      setTheatres(list);
    } catch (err) {
      setTheatresError(
        extractApiError(err, 'Unable to load theatres for your selected location.').message,
      );
    } finally {
      setIsLoadingTheatres(false);
    }
  }, [selectedLocation?.city, selectedLocation?.area]);

  useEffect(() => {
    void loadMovies();
  }, [loadMovies]);

  useEffect(() => {
    void loadTheatresForLocation();
  }, [loadTheatresForLocation]);

  const heroMovie = useMemo(
    () => trending[0] || nowShowing[0] || popular[0] || null,
    [trending, nowShowing, popular],
  );

  return (
    <MainLayout>
      <div className="cinema-container space-y-10 py-8">
        {/* Search & Location Bar */}
        <section className="grid gap-4 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <MovieSearchBar autoFocus={focusSearch} />
          </div>
          <div className="lg:col-span-4">
            <button
              type="button"
              onClick={openLocationModal}
              className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl border border-cinema-border bg-cinema-surface px-4 text-left transition-colors hover:border-zinc-600 hover:bg-cinema-elevated"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-cinema-accent" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium uppercase tracking-wider text-cinema-muted">
                    Selected Location
                  </span>
                  <span className="block truncate text-sm font-semibold text-white">
                    {selectedLocation
                      ? selectedLocation.area
                        ? `${selectedLocation.area}, ${selectedLocation.city}`
                        : selectedLocation.city
                      : 'Choose city & area'}
                  </span>
                </span>
              </span>
              <span className="shrink-0 text-xs font-semibold text-cinema-accent">Change</span>
            </button>
          </div>
        </section>

        {/* Hero Section */}
        {isLoadingMovies ? (
          <Skeleton className="h-80 w-full rounded-3xl" />
        ) : heroMovie ? (
          <HeroBanner movie={heroMovie} />
        ) : null}

        {/* Location Theatres Highlight */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white">
              <Building2 className="h-5 w-5 text-cinema-accent" />
              <span>
                {selectedLocation
                  ? `Theatres in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}`
                  : 'Theatres Near You'}
              </span>
            </h2>
            <Link
              to="/theatres"
              className="inline-flex items-center gap-1 text-sm font-semibold text-cinema-accent hover:text-red-400"
            >
              Browse all theatres
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {!selectedLocation ? (
            <div className="cinema-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-white">
                  Select your city to discover nearby cinemas
                </p>
                <p className="mt-1 text-xs text-cinema-muted">
                  Location is never guessed automatically — pick your city to filter theatres and
                  live showtimes.
                </p>
              </div>
              <button
                type="button"
                onClick={openLocationModal}
                className="cinema-btn-primary shrink-0"
              >
                <MapPin className="h-4 w-4" />
                Select City
              </button>
            </div>
          ) : isLoadingTheatres ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-28 w-full rounded-2xl" />
              ))}
            </div>
          ) : theatresError ? (
            <ErrorState message={theatresError} onRetry={() => void loadTheatresForLocation()} />
          ) : theatres.length === 0 ? (
            <EmptyState
              title={`No theatres found in ${selectedLocation.city}`}
              description="Try selecting a different area or city to view active cinema venues."
              action={
                <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
                  Change location
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {theatres.slice(0, 6).map((theatre) => (
                <Link
                  key={theatre.id}
                  to={`/shows?theatreId=${encodeURIComponent(theatre.id)}`}
                  className="cinema-card flex flex-col justify-between p-4 transition-colors hover:border-zinc-600"
                >
                  <div>
                    <h3 className="font-semibold text-white">{theatre.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-cinema-muted">{theatre.address}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-zinc-400">
                      {theatre.area}, {theatre.city}
                    </span>
                    <span className="font-semibold text-cinema-accent">View Shows →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Movie Discovery Sections */}
        <MovieSection
          id="trending"
          title="Trending Movies"
          icon={<TrendingUp className="h-5 w-5 text-cinema-accent" />}
          movies={trending}
          isLoading={isLoadingMovies}
          error={moviesError}
          emptyTitle="No trending movies right now"
          emptyDescription="Check back soon for trending titles from our catalogue."
          onRetry={() => void loadMovies()}
        />

        <MovieSection
          id="now-showing"
          title="Now Showing"
          icon={<Clapperboard className="h-5 w-5 text-cinema-accent" />}
          movies={nowShowing}
          isLoading={isLoadingMovies}
          error={moviesError}
          emptyTitle="No movies currently showing"
          emptyDescription={
            selectedLocation
              ? `No active shows listed for ${selectedLocation.city}. Try switching location.`
              : 'No active shows returned by the server.'
          }
          onRetry={() => void loadMovies()}
        />

        <MovieSection
          id="popular"
          title="Popular Movies"
          icon={<Flame className="h-5 w-5 text-amber-400" />}
          movies={popular}
          isLoading={isLoadingMovies}
          error={moviesError}
          emptyTitle="No popular movies available"
          emptyDescription="Popular titles will appear here once synced."
          onRetry={() => void loadMovies()}
        />

        <MovieSection
          id="upcoming"
          title="Upcoming Releases"
          icon={<Sparkles className="h-5 w-5 text-sky-400" />}
          movies={upcoming}
          isLoading={isLoadingMovies}
          error={moviesError}
          emptyTitle="No upcoming releases listed"
          emptyDescription="Upcoming premieres will be announced here."
          onRetry={() => void loadMovies()}
        />
      </div>
    </MainLayout>
  );
}
