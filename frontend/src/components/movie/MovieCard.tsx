import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Film, Star } from 'lucide-react';
import type { Movie } from '../../types';
import { formatRuntime, formatShowDate } from '../../utils/format';

export function MovieCard({ movie }: { movie: Movie }) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[rgba(120,170,220,0.16)] bg-cx-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-[rgba(70,160,245,0.45)] hover:shadow-blueGlow">
      <Link
        to={`/movies/${movie.id}`}
        className="relative block aspect-[2/3] w-full overflow-hidden bg-cx-app"
      >
        {movie.posterUrl && !imgError ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-cx-muted">
            <Film className="h-8 w-8 stroke-[1.4]" />
            <span className="text-xs font-medium text-cx-secondary">{movie.title}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0B1423] via-[#0B1423]/45 to-transparent" />

        {typeof movie.rating === 'number' && movie.rating > 0 && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg border border-[rgba(120,170,220,0.2)] bg-[#0B1423]/85 px-2 py-0.5 font-mono text-[11px] font-semibold text-cx-warning backdrop-blur-sm">
            <Star className="h-3 w-3 fill-[#F3B64D] text-[#F3B64D]" />
            <span>{movie.rating.toFixed(1)}</span>
          </div>
        )}

        {movie.status === 'UPCOMING' && (
          <span className="absolute right-3 top-3 rounded-lg border border-[rgba(70,160,245,0.35)] bg-[#0B1423]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cx-blue-soft">
            Upcoming
          </span>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-cx-action/90 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 shadow-blueGlow transition-opacity duration-200 group-hover:opacity-100">
          <span>Book</span>
          <ArrowUpRight className="h-3 w-3" />
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <Link to={`/movies/${movie.id}`}>
            <h3 className="line-clamp-1 font-heading text-sm font-bold text-cx-text transition-colors group-hover:text-cx-blue-soft">
              {movie.title}
            </h3>
          </Link>

          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-cx-secondary">
            <span className="truncate">
              {movie.genres?.slice(0, 2).join(' · ') || movie.language || 'Feature'}
            </span>
            {movie.runtimeMinutes ? (
              <span className="shrink-0 font-mono text-[10px] text-cx-muted">
                {formatRuntime(movie.runtimeMinutes)}
              </span>
            ) : null}
          </div>
        </div>

        {movie.releaseDate && (
          <p className="mt-2.5 flex items-center gap-1.5 border-t border-[rgba(255,255,255,0.06)] pt-2 text-[11px] text-cx-muted">
            <Calendar className="h-3 w-3 text-cx-blue-electric" />
            <span>{formatShowDate(movie.releaseDate)}</span>
          </p>
        )}
      </div>
    </article>
  );
}
