import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, ChevronRight, Clapperboard, Flame, MapPin, Sparkles, TrendingUp } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { movieService } from '../../services/movieService';
import { showService } from '../../services/showService';
import { theatreService } from '../../services/theatreService';
import { extractApiError } from '../../services/api';
import { useLocationContext } from '../../context/LocationContext';
import type { Movie, Theatre } from '../../types';
import { HeroBanner } from '../../components/movie/HeroBanner';
import { MovieCard } from '../../components/movie/MovieCard';
import { MovieSearchBar } from '../../components/movie/MovieSearchBar';
import { MovieRowSkeleton, Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';

type FilterTab = 'ALL' | 'NOW_SHOWING' | 'TRENDING' | 'POPULAR' | 'UPCOMING';

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'ALL', label: 'All Discovery' },
  { key: 'NOW_SHOWING', label: 'Now Showing' },
  { key: 'TRENDING', label: 'Trending' },
  { key: 'POPULAR', label: 'Popular' },
  { key: 'UPCOMING', label: 'Upcoming' },
];

export function HomePage() {
  const [searchParams] = useSearchParams();
  const focusSearch = searchParams.get('focusSearch') === '1';

  const { selectedLocation, openLocationModal } = useLocationContext();

  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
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
      const showsPromise =
        typeof showService?.getShows === 'function'
          ? showService.getShows({ city }).catch(() => [])
          : Promise.resolve([]);

      let catalogError: unknown = null;
      const [trendingRes, popularRes, showsRes] = await Promise.all([
        movieService.getTrending(city).catch((err) => {
          catalogError = err;
          return [] as Movie[];
        }),
        movieService.getPopular(city).catch((err) => {
          if (!catalogError) catalogError = err;
          return [] as Movie[];
        }),
        showsPromise,
      ]);

      // Build Now Showing movies from active scheduled shows so users can book seeded shows directly
      const nowMap = new Map<string, Movie>();
      for (const show of showsRes) {
        if (!show.movieId || nowMap.has(show.movieId)) continue;
        nowMap.set(show.movieId, {
          id: show.movieId,
          tmdbId: Number(show.movieId) || undefined,
          title: show.movieTitle || 'Featured Screening',
          overview: `Now playing at ${show.theatreName}${show.theatreCity ? `, ${show.theatreCity}` : ''}.`,
          posterUrl: show.moviePosterUrl || '',
          genres: [],
          releaseDate: show.showDate || '',
          language: show.language,
          status: 'NOW_SHOWING',
        });
      }

      if (catalogError && trendingRes.length === 0 && popularRes.length === 0 && nowMap.size === 0) {
        throw catalogError;
      }

      setTrending(trendingRes);
      setPopular(popularRes);
      setNowShowing(nowMap.size > 0 ? Array.from(nowMap.values()) : popularRes);
      setUpcoming([]);
    } catch (err) {
      setMoviesError(extractApiError(err, 'Unable to load movies right now.').message);
    } finally {
      setIsLoadingMovies(false);
    }
  }, [selectedLocation?.city]);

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

  const featuredMovie = useMemo(
    () => trending[0] || nowShowing[0] || popular[0] || upcoming[0] || null,
    [trending, nowShowing, popular, upcoming],
  );

  const renderCollection = (
    title: string,
    icon: React.ReactNode,
    list: Movie[],
    emptyTitle: string,
    emptyDesc: string,
    horizontalOnMobile = false,
  ) => (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-cx-text">
          {icon}
          <span>{title}</span>
        </h2>
        {list.length > 0 && (
          <span className="font-mono text-xs text-cx-muted">{list.length} titles</span>
        )}
      </div>

      {isLoadingMovies ? (
        <MovieRowSkeleton count={5} />
      ) : moviesError ? (
        <ErrorState message={moviesError} onRetry={() => void loadMovies()} />
      ) : list.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDesc} />
      ) : (
        <div
          className={
            horizontalOnMobile
              ? 'flex gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:overflow-visible'
              : 'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
          }
        >
          {list.map((movie) => (
            <div key={movie.id} className={horizontalOnMobile ? 'w-[170px] shrink-0 sm:w-auto' : ''}>
              <MovieCard movie={movie} />
            </div>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <MainLayout focusSearch={focusSearch}>
      <div className="cinema-container space-y-8 py-6 sm:py-8">
        {/* Compact Search, Location & Filter Bar */}
        <section className="grid gap-3 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <MovieSearchBar autoFocus={focusSearch} />
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
            <button
              type="button"
              onClick={openLocationModal}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[rgba(120,170,220,0.16)] bg-cx-surface px-3.5 text-xs font-medium text-cx-text transition-colors hover:border-[rgba(70,160,245,0.4)]"
            >
              <MapPin className="h-3.5 w-3.5 text-cx-blue-electric" />
              <span className="max-w-[160px] truncate">
                {selectedLocation
                  ? selectedLocation.area
                    ? `${selectedLocation.area}, ${selectedLocation.city}`
                    : selectedLocation.city
                  : 'Select city & area'}
              </span>
              <span className="text-cx-blue-soft">Change</span>
            </button>
            <Link to="/shows" className="cinema-btn-secondary h-10">
              Browse Showtimes
            </Link>
          </div>
        </section>

        {/* Category Filter Pills */}
        <div role="tablist" aria-label="Movie collections" className="flex flex-wrap gap-2">
          {FILTER_TABS.map((tab) => {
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

        {/* Featured Movie Showcase */}
        {isLoadingMovies ? (
          <Skeleton className="h-72 w-full rounded-2xl" />
        ) : featuredMovie ? (
          <HeroBanner movie={featuredMovie} />
        ) : null}

        {/* Theatre Discovery Strip for Selected City */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-cx-text">
              <Building2 className="h-4 w-4 text-cx-blue-electric" />
              <span>
                {selectedLocation
                  ? `Theatres in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}`
                  : 'Theatres Near You'}
              </span>
            </h2>
            <Link
              to="/theatres"
              className="inline-flex items-center gap-1 text-xs font-semibold text-cx-blue-soft hover:underline"
            >
              View All Theatres
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!selectedLocation ? (
            <div className="cinema-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-cx-text">
                  Select your city to view nearby theatres
                </p>
                <p className="mt-1 text-xs text-cx-secondary">
                  Location is never guessed automatically — select your city to filter cinemas and
                  live showtimes.
                </p>
              </div>
              <button type="button" onClick={openLocationModal} className="cinema-btn-primary">
                <MapPin className="h-3.5 w-3.5" />
                Select City
              </button>
            </div>
          ) : isLoadingTheatres ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Skeleton key={idx} className="h-28 w-full" />
              ))}
            </div>
          ) : theatresError ? (
            <ErrorState message={theatresError} onRetry={() => void loadTheatresForLocation()} />
          ) : theatres.length === 0 ? (
            <EmptyState
              title={`No theatres found in ${selectedLocation.city}`}
              description="Try choosing a different area or city to discover screening venues."
              action={
                <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
                  Change Location
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {theatres.slice(0, 6).map((theatre) => (
                <Link
                  key={theatre.id}
                  to={`/shows?theatreId=${encodeURIComponent(theatre.id)}`}
                  className="cinema-card flex flex-col justify-between p-4 transition-all hover:border-[rgba(70,160,245,0.4)] hover:bg-cx-tertiary"
                >
                  <div>
                    <h3 className="font-heading text-sm font-bold text-cx-text">{theatre.name}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-cx-secondary">{theatre.address}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[rgba(255,255,255,0.06)] pt-2.5 text-xs">
                    <span className="text-cx-muted">
                      {theatre.area}, {theatre.city}
                    </span>
                    <span className="font-semibold text-cx-blue-soft">View Shows →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Collections */}
        {(activeTab === 'ALL' || activeTab === 'TRENDING') &&
          renderCollection(
            'Trending Movies',
            <TrendingUp className="h-4 w-4 text-cx-blue-electric" />,
            trending,
            'No trending movies right now',
            'Trending titles will appear once synced by the server.',
            true,
          )}

        {(activeTab === 'ALL' || activeTab === 'NOW_SHOWING') &&
          renderCollection(
            'Now Showing',
            <Clapperboard className="h-4 w-4 text-cx-blue-electric" />,
            nowShowing,
            'No movies currently showing',
            selectedLocation
              ? `No active screenings found for ${selectedLocation.city}. Try another city.`
              : 'No active shows returned by the server.',
          )}

        {(activeTab === 'ALL' || activeTab === 'POPULAR') &&
          renderCollection(
            'Popular Movies',
            <Flame className="h-4 w-4 text-cx-warning" />,
            popular,
            'No popular movies available',
            'Popular titles will appear once synced.',
            true,
          )}

        {(activeTab === 'ALL' || activeTab === 'UPCOMING') &&
          renderCollection(
            'Upcoming Releases',
            <Sparkles className="h-4 w-4 text-cx-blue-soft" />,
            upcoming,
            'No upcoming releases listed',
            'Upcoming premieres will appear here.',
          )}
      </div>
    </MainLayout>
  );
}
