import { useEffect, useMemo, useState } from 'react';
import { MapPin, RefreshCw, Search, Check, X } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useLocationContext } from '../../context/LocationContext';
import { Spinner } from '../common/Spinner';

export function LocationModal() {
  const {
    selectedLocation,
    availableLocations,
    isLoadingLocations,
    locationError,
    isLocationModalOpen,
    closeLocationModal,
    setSelectedLocation,
    refreshLocations,
  } = useLocationContext();

  const [cityFilter, setCityFilter] = useState('');
  const [draftCity, setDraftCity] = useState<string>(selectedLocation?.city || '');
  const [draftArea, setDraftArea] = useState<string>(selectedLocation?.area || '');

  useEffect(() => {
    if (isLocationModalOpen) {
      setDraftCity(selectedLocation?.city || '');
      setDraftArea(selectedLocation?.area || '');
      setCityFilter('');
    }
  }, [isLocationModalOpen, selectedLocation]);

  const filteredCities = useMemo(() => {
    const q = cityFilter.trim().toLowerCase();
    if (!q) return availableLocations;
    return availableLocations.filter(
      (item) =>
        item.city.toLowerCase().includes(q) ||
        item.areas.some((a) => a.toLowerCase().includes(q)),
    );
  }, [availableLocations, cityFilter]);

  const activeCityOption = useMemo(
    () => availableLocations.find((c) => c.city.toLowerCase() === draftCity.toLowerCase()),
    [availableLocations, draftCity],
  );

  const handleApply = () => {
    const trimmedCity = draftCity.trim();
    if (!trimmedCity) {
      setSelectedLocation(null);
      closeLocationModal();
      return;
    }
    setSelectedLocation({
      city: trimmedCity,
      area: draftArea.trim() || undefined,
    });
    closeLocationModal();
  };

  const handleClear = () => {
    setDraftCity('');
    setDraftArea('');
    setSelectedLocation(null);
    closeLocationModal();
  };

  return (
    <Modal
      isOpen={isLocationModalOpen}
      onClose={closeLocationModal}
      title="Select your location"
      description="Choose your city and optional area to view theatres and live showtimes."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            placeholder="Filter available cities or areas..."
            className="cinema-input pl-10"
            aria-label="Filter cities"
          />
        </div>

        {isLoadingLocations ? (
          <div className="flex items-center justify-center gap-2.5 py-8 text-sm text-cinema-muted">
            <Spinner className="h-4 w-4" />
            <span>Loading theatre locations...</span>
          </div>
        ) : locationError ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            <p>{locationError}</p>
            <button
              type="button"
              onClick={() => void refreshLocations()}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-white underline"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry loading cities
            </button>
          </div>
        ) : filteredCities.length === 0 ? (
          <div className="rounded-xl border border-cinema-border bg-cinema-elevated p-5 text-center text-sm text-cinema-muted">
            No matching cities returned by the backend.
          </div>
        ) : (
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-cinema-muted">
              Available Cities
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {filteredCities.map((item) => {
                const isSelected = draftCity.toLowerCase() === item.city.toLowerCase();
                return (
                  <button
                    key={item.city}
                    type="button"
                    onClick={() => {
                      setDraftCity(item.city);
                      setDraftArea('');
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-all ${
                      isSelected
                        ? 'border-cinema-accent bg-cinema-accent-soft text-white'
                        : 'border-cinema-border bg-cinema-elevated text-zinc-300 hover:border-zinc-600 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cinema-accent" />
                      <span className="truncate">{item.city}</span>
                    </span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-cinema-accent" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeCityOption && activeCityOption.areas.length > 0 && (
          <div>
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-cinema-muted">
              Area in {activeCityOption.city} (Optional)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftArea('')}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  draftArea === ''
                    ? 'border-cinema-accent bg-cinema-accent text-white'
                    : 'border-cinema-border bg-cinema-elevated text-zinc-300 hover:border-zinc-600'
                }`}
              >
                All areas
              </button>
              {activeCityOption.areas.map((area) => {
                const selected = draftArea.toLowerCase() === area.toLowerCase();
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setDraftArea(area)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-cinema-accent bg-cinema-accent text-white'
                        : 'border-cinema-border bg-cinema-elevated text-zinc-300 hover:border-zinc-600'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cinema-border pt-4">
          <button
            type="button"
            onClick={handleClear}
            className="cinema-btn-ghost text-xs text-zinc-400"
          >
            <X className="h-3.5 w-3.5" />
            Clear location filter
          </button>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={closeLocationModal} className="cinema-btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleApply} className="cinema-btn-primary">
              Apply location
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
