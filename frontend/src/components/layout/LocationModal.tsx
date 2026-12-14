import { useEffect, useMemo, useState } from 'react';
import { Check, MapPin, RefreshCw, Search, X } from 'lucide-react';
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
      title="Select City & Area"
      description="Filter theatres and live showtimes by your city."
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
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
          <div className="flex items-center justify-center gap-2.5 py-8 text-xs text-cx-secondary">
            <Spinner className="h-4 w-4" />
            <span>Loading theatre locations...</span>
          </div>
        ) : locationError ? (
          <div className="rounded-xl border border-[rgba(240,106,117,0.35)] bg-[rgba(240,106,117,0.1)] p-4 text-xs text-cx-text">
            <p>{locationError}</p>
            <button
              type="button"
              onClick={() => void refreshLocations()}
              className="mt-3 inline-flex items-center gap-1.5 font-semibold text-cx-blue-soft underline"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry loading cities
            </button>
          </div>
        ) : filteredCities.length === 0 ? (
          <div className="rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-5 text-center text-xs text-cx-secondary">
            No matching cities returned by the backend.
          </div>
        ) : (
          <div>
            <p className="cx-label mb-2.5">Available Cities</p>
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
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                      isSelected
                        ? 'border-cx-focus bg-[#123257] text-white shadow-blueGlow'
                        : 'border-[rgba(120,170,220,0.16)] bg-cx-app text-cx-secondary hover:border-[rgba(70,160,245,0.35)] hover:text-cx-text'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                      <span className="truncate">{item.city}</span>
                    </span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-cx-blue-soft" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeCityOption && activeCityOption.areas.length > 0 && (
          <div>
            <p className="cx-label mb-2.5">Area in {activeCityOption.city} (Optional)</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftArea('')}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  draftArea === ''
                    ? 'border-cx-focus bg-cx-action text-white'
                    : 'border-[rgba(120,170,220,0.16)] bg-cx-app text-cx-secondary hover:border-[rgba(70,160,245,0.35)]'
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
                        ? 'border-cx-focus bg-cx-action text-white'
                        : 'border-[rgba(120,170,220,0.16)] bg-cx-app text-cx-secondary hover:border-[rgba(70,160,245,0.35)]'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(120,170,220,0.14)] pt-4">
          <button type="button" onClick={handleClear} className="cinema-btn-ghost">
            <X className="h-3.5 w-3.5" />
            Clear filter
          </button>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={closeLocationModal} className="cinema-btn-secondary">
              Cancel
            </button>
            <button type="button" onClick={handleApply} className="cinema-btn-primary">
              Apply Location
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
