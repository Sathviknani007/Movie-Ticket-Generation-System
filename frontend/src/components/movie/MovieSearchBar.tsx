import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Search, Star, X } from 'lucide-react';
import { movieService } from '../../services/movieService';
import { extractApiError } from '../../services/api';
import type { Movie } from '../../types';
import { useLocationContext } from '../../context/LocationContext';
import { Spinner } from '../common/Spinner';

interface MovieSearchBarProps {
  autoFocus?: boolean;
  onRequestClose?: () => void;
}

export function MovieSearchBar({ autoFocus = false, onRequestClose }: MovieSearchBarProps) {
  const { selectedLocation } = useLocationContext();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Movie[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      setActiveIndex(-1);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const movies = await movieService.searchMovies(trimmed, selectedLocation?.city);
        if (!cancelled) {
          setResults(movies);
          setIsOpen(true);
          setActiveIndex(-1);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(extractApiError(err, 'Unable to search movies right now.').message);
          setResults([]);
          setIsOpen(true);
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, selectedLocation?.city]);

  const handleSelectMovie = (movie: Movie) => {
    setIsOpen(false);
    onRequestClose?.();
    navigate(`/movies/${movie.id}`);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setSearchError(null);
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && event.key === 'ArrowDown' && results.length > 0) {
      setIsOpen(true);
      setActiveIndex(0);
      return;
    }

    if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      onRequestClose?.();
      return;
    }

    if (!isOpen || results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      handleSelectMovie(results[activeIndex]);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value.trim()) {
              setIsOpen(false);
            }
          }}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search movies by title..."
          aria-label="Search movies by title"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className="cinema-input rounded-full pl-10 pr-12"
        />
        <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
          {isSearching && <Spinner className="h-3.5 w-3.5" />}
          {query ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              className="rounded-full p-1 text-cx-secondary transition-colors hover:bg-cx-tertiary hover:text-cx-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : onRequestClose ? (
            <button
              type="button"
              onClick={onRequestClose}
              aria-label="Close search"
              className="rounded-full p-1 text-cx-secondary transition-colors hover:bg-cx-tertiary hover:text-cx-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {isOpen && query.trim() && (
        <div
          role="listbox"
          aria-label="Movie search results"
          className="animate-cx-in absolute left-0 right-0 z-40 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-[rgba(120,170,220,0.22)] bg-cx-surface p-2 shadow-app"
        >
          {isSearching ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-cx-secondary">
              <Spinner className="h-4 w-4" />
              <span>Searching movies...</span>
            </div>
          ) : searchError ? (
            <div className="px-4 py-5 text-center text-xs text-cx-error">{searchError}</div>
          ) : results.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-cx-secondary">
              No movies found matching &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((movie, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={movie.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onClick={() => handleSelectMovie(movie)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                        isActive ? 'bg-cx-tertiary' : 'hover:bg-cx-tertiary/70'
                      }`}
                    >
                      <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-[rgba(120,170,220,0.16)] bg-cx-app">
                        {movie.posterUrl ? (
                          <img
                            src={movie.posterUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-cx-muted">
                            <Film className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-cx-text">{movie.title}</p>
                        <p className="mt-0.5 truncate text-xs text-cx-secondary">
                          {movie.genres?.slice(0, 3).join(' · ') || movie.language || 'Feature Film'}
                        </p>
                      </div>
                      {typeof movie.rating === 'number' && movie.rating > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-cx-app px-2 py-0.5 font-mono text-xs text-cx-warning">
                          <Star className="h-3 w-3 fill-[#F3B64D] text-[#F3B64D]" />
                          {movie.rating.toFixed(1)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
