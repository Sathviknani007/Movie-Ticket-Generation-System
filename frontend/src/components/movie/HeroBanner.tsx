import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Film, Info, Star, Ticket } from 'lucide-react';
import type { Movie } from '../../types';
import { formatRuntime, formatShowDate } from '../../utils/format';

export function HeroBanner({ movie }: { movie: Movie }) {
  const [posterErr, setPosterErr] = useState(false);
  const imageSource = movie.backdropUrl || movie.posterUrl;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[rgba(120,170,220,0.18)] bg-cx-surface">
      {imageSource && (
        <div className="pointer-events-none absolute inset-0">
          <img
            src={imageSource}
            alt=""
            className="h-full w-full object-cover object-center opacity-28"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1423] via-[#0B1423]/92 to-[#0B1423]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1423] via-transparent to-transparent" />
        </div>
      )}

      <div className="relative z-10 grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[rgba(70,160,245,0.4)] bg-cx-action/20 px-3 py-0.5 text-[11px] font-semibold text-cx-blue-soft">
              Featured Screening
            </span>
            {typeof movie.rating === 'number' && movie.rating > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(120,170,220,0.18)] bg-cx-app/80 px-2.5 py-0.5 font-mono text-xs text-cx-warning">
                <Star className="h-3 w-3 fill-[#F3B64D] text-[#F3B64D]" />
                {movie.rating.toFixed(1)}
              </span>
            )}
            {movie.certification && (
              <span className="rounded-full border border-[rgba(120,170,220,0.18)] bg-cx-app/80 px-2.5 py-0.5 text-[11px] text-cx-secondary">
                {movie.certification}
              </span>
            )}
          </div>

          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-cx-text sm:text-3xl lg:text-4xl">
              {movie.title}
            </h1>
            {movie.genres && movie.genres.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {movie.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-lg border border-[rgba(120,170,220,0.16)] bg-cx-tertiary/80 px-2.5 py-0.5 text-[11px] font-medium text-cx-secondary"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}
          </div>

          <p className="line-clamp-3 max-w-2xl text-xs leading-relaxed text-cx-secondary sm:text-sm">
            {movie.overview}
          </p>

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
            {movie.language && (
              <span className="inline-flex items-center gap-1.5">
                <Film className="h-3.5 w-3.5 text-cx-blue-electric" />
                {movie.language}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link to={`/movies/${movie.id}`} className="cinema-btn-primary">
              <Ticket className="h-4 w-4" />
              Book Tickets
            </Link>
            <Link to={`/movies/${movie.id}`} className="cinema-btn-secondary">
              <Info className="h-4 w-4" />
              View Details
            </Link>
          </div>
        </div>

        <div className="hidden justify-end lg:col-span-4 lg:flex">
          <Link
            to={`/movies/${movie.id}`}
            className="block w-48 overflow-hidden rounded-2xl border border-[rgba(70,160,245,0.28)] bg-cx-app shadow-app transition-transform duration-300 hover:scale-[1.02]"
          >
            {movie.posterUrl && !posterErr ? (
              <img
                src={movie.posterUrl}
                alt={movie.title}
                onError={() => setPosterErr(true)}
                className="aspect-[2/3] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[2/3] w-full items-center justify-center text-cx-muted">
                <Film className="h-10 w-10" />
              </div>
            )}
          </Link>
        </div>
      </div>
    </section>
  );
}
