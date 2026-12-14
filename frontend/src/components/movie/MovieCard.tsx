import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Film, Star } from 'lucide-react';
import type { Movie } from '../../types';
import { formatShowDate } from '../../utils/format';

export function MovieCard({ movie }: { movie: Movie }) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="cinema-card group flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-zinc-700">
      <Link
        to={`/movies/${movie.id}`}
        className="relative block aspect-[2/3] w-full overflow-hidden bg-cinema-elevated"
      >
        {movie.posterUrl && !imgError ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-zinc-500">
            <Film className="h-10 w-10 text-zinc-600" />
            <span className="text-xs font-medium">{movie.title}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        {typeof movie.rating === 'number' && movie.rating > 0 && (
          <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/75 px-2 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{movie.rating.toFixed(1)}</span>
          </div>
        )}

        {movie.status === 'UPCOMING' && (
          <span className="absolute right-3 top-3 rounded-lg bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
            Upcoming
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link to={`/movies/${movie.id}`}>
            <h3 className="line-clamp-1 text-base font-bold text-white transition-colors group-hover:text-cinema-accent">
              {movie.title}
            </h3>
          </Link>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-cinema-muted">
            {movie.genres && movie.genres.length > 0 && (
              <span className="line-clamp-1">{movie.genres.slice(0, 2).join(' · ')}</span>
            )}
          </div>

          {movie.releaseDate && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-zinc-400">
              <Calendar className="h-3.5 w-3.5 text-zinc-500" />
              <span>{formatShowDate(movie.releaseDate)}</span>
            </p>
          )}
        </div>

        <Link to={`/movies/${movie.id}`} className="cinema-btn-primary mt-4 w-full py-2 text-xs">
          {movie.status === 'UPCOMING' ? 'View Details' : 'Book Now'}
        </Link>
      </div>
    </article>
  );
}
