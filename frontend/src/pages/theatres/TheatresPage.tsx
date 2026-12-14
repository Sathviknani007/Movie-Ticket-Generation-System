import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Monitor, Navigation } from 'lucide-react';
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

  const hasCoordinates = theatres.some(
    (t) => typeof t.latitude === 'number' && typeof t.longitude === 'number',
  );

  return (
    <MainLayout>
      <div className="cinema-container space-y-8 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-white">
              <Building2 className="h-7 w-7 text-cinema-accent" />
              Theatres & Cinemas
            </h1>
            <p className="mt-1 text-sm text-cinema-muted">
              {selectedLocation
                ? `Showing cinema locations in ${selectedLocation.area ? `${selectedLocation.area}, ` : ''}${selectedLocation.city}.`
                : 'Select a city to filter nearby theatres and screens.'}
            </p>
          </div>
          <button type="button" onClick={openLocationModal} className="cinema-btn-primary">
            <MapPin className="h-4 w-4" />
            {selectedLocation
              ? selectedLocation.area
                ? `${selectedLocation.area}, ${selectedLocation.city}`
                : selectedLocation.city
              : 'Select City / Area'}
          </button>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-44 w-full rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadTheatres()} />
        ) : theatres.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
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
          <div className="space-y-8">
            {hasCoordinates && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-cinema-muted">
                    <Navigation className="h-4 w-4 text-cinema-accent" />
                    Theatre Locations Map
                  </h2>
                  {selectedTheatre && (
                    <span className="text-xs text-zinc-300">
                      Highlighted: <strong className="text-white">{selectedTheatre.name}</strong>
                    </span>
                  )}
                </div>
                <TheatreMap
                  theatres={theatres}
                  selectedTheatreId={selectedTheatre?.id}
                  onSelectTheatre={setSelectedTheatre}
                />
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {theatres.map((theatre) => {
                const isHighlighted = selectedTheatre?.id === theatre.id;
                return (
                  <div
                    key={theatre.id}
                    onClick={() => setSelectedTheatre(theatre)}
                    className={`cinema-card flex cursor-pointer flex-col justify-between p-5 transition-all ${
                      isHighlighted ? 'border-cinema-accent/70' : 'hover:border-zinc-600'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-lg font-bold text-white">{theatre.name}</h3>
                        {typeof theatre.distanceKm === 'number' && (
                          <span className="shrink-0 rounded-lg border border-cinema-border bg-cinema-elevated px-2 py-0.5 text-xs text-zinc-300">
                            {theatre.distanceKm.toFixed(1)} km
                          </span>
                        )}
                      </div>

                      <p className="flex items-start gap-2 text-xs leading-relaxed text-cinema-muted">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cinema-accent" />
                        <span>{theatre.address}</span>
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-cinema-elevated px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                          {theatre.area}, {theatre.city}
                        </span>
                        {typeof theatre.screenCount === 'number' && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-cinema-elevated px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                            <Monitor className="h-3 w-3 text-cinema-accent" />
                            {theatre.screenCount} screens
                          </span>
                        )}
                        {theatre.facilities?.slice(0, 3).map((facility) => (
                          <span
                            key={facility}
                            className="rounded-md border border-cinema-border px-2 py-0.5 text-[11px] text-zinc-400"
                          >
                            {facility}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 border-t border-cinema-border pt-4">
                      <Link
                        to={`/shows?theatreId=${encodeURIComponent(theatre.id)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="cinema-btn-primary w-full py-2 text-xs"
                      >
                        Browse Showtimes
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
