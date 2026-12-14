import { Link } from 'react-router-dom';
import { Calendar, Clock, Film, Info, Star, Ticket } from 'lucide-react';
import type { Movie } from '../../types';
import { formatRuntime, formatShowDate } from '../../utils/format';

export function HeroBanner({ movie }: { movie: Movie }) {
  const imageSource = movie.backdropUrl || movie.posterUrl;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-cinema-border bg-cinema-surface shadow-card">
      {imageSource && (
        <div className="absolute inset-0">
          <img
            src={imageSource}
            alt=""
            className="h-full w-full object-cover object-center opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cinema-bg via-cinema-bg/90 to-cinema-bg/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-cinema-bg via-transparent to-transparent" />
        </div>
      )}

      <div className="relative z-10 grid items-end gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:p-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-cinema-accent px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              Featured Premiere
            </span>
            {typeof movie.rating === 'number' && movie.rating > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {movie.rating.toFixed(1)}
              </span>
            )}
            {movie.certification && (
              <span className="rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-xs font-medium text-zinc-200">
                {movie.certification}
              </span>
            )}
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              {movie.title}
            </h1>
            {movie.genres && movie.genres.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {movie.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-lg border border-cinema-border bg-cinema-elevated/85 px-2.5 py-1 text-xs font-medium text-zinc-200"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}
          </div>

          <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {movie.overview}
          </p>

          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-300 sm:text-sm">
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
            {movie.language && (
              <span className="inline-flex items-center gap-1.5">
                <Film className="h-4 w-4 text-cinema-accent" />
                {movie.language}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to={`/movies/${movie.id}`} className="cinema-btn-primary px-6 py-3">
              <Ticket className="h-4 w-4" />
              Book Tickets
            </Link>
            <Link to={`/movies/${movie.id}`} className="cinema-btn-secondary px-6 py-3">
              <Info className="h-4 w-4" />
              View Details
            </Link>
          </div>
        </div>

        {movie.posterUrl && (
          <div className="hidden justify-end lg:col-span-4 lg:flex">
            <Link
              to={`/movies/${movie.id}`}
              className="block w-56 overflow-hidden rounded-2xl border border-white/15 shadow-card transition-transform duration-300 hover:scale-[1.02]"
            >
              <img
                src={movie.posterUrl}
                alt={movie.title}
                className="aspect-[2/3] w-full object-cover"
              />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
