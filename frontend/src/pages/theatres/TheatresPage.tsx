import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Monitor, Navigation, Search } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { theatreService } from '../../services/theatreService';
import { extractApiError } from '../../services/api';
import { useLocationContext } from '../../context/LocationContext';
import type { Theatre } from '../../types';
import { TheatreMap } from '../../components/theatre/TheatreMap';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';

export function TheatresPage() {
  const { selectedLocation, openLocationModal } = useLocationContext();

  const [theatres, setTheatres] = useState<Theatre[]>([]);
  const [selectedTheatre, setSelectedTheatre] = useState<Theatre | null>(null);
  const [filterText, setFilterText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTheatres = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await theatreService.getTheatres({
        city: selectedLocation?.city,
        area: selectedLocation?.area,
      });
      setTheatres(list);
      setSelectedTheatre(list[0] || null);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load theatres.').message);
    } finally {
      setIsLoading(false);
    }
  }, [selectedLocation?.city, selectedLocation?.area]);

  useEffect(() => {
    void loadTheatres();
  }, [loadTheatres]);

  const filteredTheatres = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return theatres;
    return theatres.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.address.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q),
    );
  }, [theatres, filterText]);

  return (
    <MainLayout>
      <div className="cinema-container space-y-6 py-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 font-heading text-2xl font-bold text-cx-text sm:text-3xl">
              <Building2 className="h-6 w-6 text-cx-blue-electric" />
              Theatres &amp; Cinemas
            </h1>
            <p className="mt-1 text-xs text-cx-secondary">
              {selectedLocation
                ? `Showing venues in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}.`
                : 'Select a city to filter nearby theatres and view map pins.'}
            </p>
          </div>
          <button type="button" onClick={openLocationModal} className="cinema-btn-primary">
            <MapPin className="h-3.5 w-3.5" />
            {selectedLocation
              ? selectedLocation.area
                ? `${selectedLocation.area}, ${selectedLocation.city}`
                : selectedLocation.city
              : 'Select City / Area'}
          </button>
        </div>

        {isLoading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-32 w-full" />
              ))}
            </div>
            <Skeleton className="h-[480px] w-full lg:col-span-7" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadTheatres()} />
        ) : theatres.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-5 w-5" />}
            title="No theatres found"
            description={
              selectedLocation
                ? `No theatres were found in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}.`
                : 'No theatres are currently listed.'
            }
            action={
              <button type="button" onClick={openLocationModal} className="cinema-btn-secondary">
                Change location
              </button>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* LEFT PANEL */}
            <div className="space-y-4 lg:col-span-5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
                <input
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Search theatres by name or area..."
                  aria-label="Filter theatres"
                  className="cinema-input pl-10"
                />
              </div>

              {filteredTheatres.length === 0 ? (
                <EmptyState
                  title="No matching theatres"
                  description="Clear the filter text to view all theatres in this location."
                />
              ) : (
                <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
                  {filteredTheatres.map((theatre) => {
                    const isHighlighted = selectedTheatre?.id === theatre.id;
                    return (
                      <div
                        key={theatre.id}
                        onClick={() => setSelectedTheatre(theatre)}
                        className={`cinema-card cursor-pointer p-4 transition-all ${
                          isHighlighted
                            ? 'border-cx-focus bg-[#122D4E] shadow-blueGlow'
                            : 'hover:border-[rgba(70,160,245,0.35)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-heading text-base font-bold text-cx-text">
                            {theatre.name}
                          </h2>
                          {typeof theatre.distanceKm === 'number' && (
                            <span className="shrink-0 rounded-lg border border-[rgba(120,170,220,0.18)] bg-cx-app px-2 py-0.5 font-mono text-[11px] text-cx-secondary">
                              {theatre.distanceKm.toFixed(1)} km
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 flex items-start gap-2 text-xs leading-relaxed text-cx-secondary">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                          <span>{theatre.address}</span>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <span className="rounded-lg bg-cx-app px-2 py-0.5 text-[11px] text-cx-secondary">
                            {theatre.area}, {theatre.city}
                          </span>
                          {typeof theatre.screenCount === 'number' && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-cx-app px-2 py-0.5 text-[11px] text-cx-secondary">
                              <Monitor className="h-3 w-3 text-cx-blue-electric" />
                              {theatre.screenCount} screens
                            </span>
                          )}
                          {theatre.facilities?.slice(0, 3).map((facility) => (
                            <span
                              key={facility}
                              className="rounded-lg border border-[rgba(120,170,220,0.14)] px-2 py-0.5 text-[11px] text-cx-muted"
                            >
                              {facility}
                            </span>
                          ))}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-[rgba(255,255,255,0.06)] pt-3">
                          <span className="text-[11px] text-cx-muted">
                            {isHighlighted ? 'Selected on map' : 'Click to focus pin'}
                          </span>
                          <Link
                            to={`/shows?theatreId=${encodeURIComponent(theatre.id)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs font-semibold text-cx-blue-soft hover:underline"
                          >
                            Browse Showtimes →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT PANEL */}
            <div className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="cx-label flex items-center gap-1.5">
                  <Navigation className="h-3.5 w-3.5 text-cx-blue-electric" />
                  Theatre Map
                </h2>
                {selectedTheatre && (
                  <span className="text-xs font-medium text-cx-blue-soft">
                    {selectedTheatre.name}
                  </span>
                )}
              </div>
              <TheatreMap
                theatres={filteredTheatres}
                selectedTheatreId={selectedTheatre?.id}
                onSelectTheatre={setSelectedTheatre}
              />
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
