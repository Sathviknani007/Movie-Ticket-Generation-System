import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { theatreService } from '../services/theatreService';
import type { CityLocationOption, LocationSelection } from '../types';
import { useAuth } from './AuthContext';

const LOCATION_STORAGE_KEY = 'cinevault_selected_location';

interface LocationContextValue {
  selectedLocation: LocationSelection | null;
  availableLocations: CityLocationOption[];
  isLoadingLocations: boolean;
  locationError: string | null;
  isLocationModalOpen: boolean;
  openLocationModal: () => void;
  closeLocationModal: () => void;
  setSelectedLocation: (location: LocationSelection | null) => void;
  refreshLocations: () => Promise<void>;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

function readStoredLocation(): LocationSelection | null {
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocationSelection>;
    if (typeof parsed.city === 'string' && parsed.city.trim()) {
      return {
        city: parsed.city.trim(),
        area: typeof parsed.area === 'string' && parsed.area.trim() ? parsed.area.trim() : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, customer } = useAuth();
  const [selectedLocation, setSelectedLocationState] = useState<LocationSelection | null>(() =>
    readStoredLocation(),
  );
  const [availableLocations, setAvailableLocations] = useState<CityLocationOption[]>([]);
  const [isLoadingLocations, setIsLoadingLocations] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);

  const setSelectedLocation = useCallback((location: LocationSelection | null) => {
    setSelectedLocationState(location);
    try {
      if (location) {
        window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(location));
      } else {
        window.localStorage.removeItem(LOCATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const refreshLocations = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoadingLocations(true);
    setLocationError(null);
    try {
      const locations = await theatreService.getLocations();
      setAvailableLocations(locations);
    } catch (err) {
      setLocationError(
        err instanceof Error ? err.message : 'Unable to load available cities and areas.',
      );
    } finally {
      setIsLoadingLocations(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshLocations();
    }
  }, [isAuthenticated, refreshLocations]);

  // If user has no stored preference yet, hydrate from their saved profile city if present
  useEffect(() => {
    if (!selectedLocation && customer?.preferredCity) {
      setSelectedLocation({
        city: customer.preferredCity,
        area: customer.preferredArea || undefined,
      });
    }
  }, [customer, selectedLocation, setSelectedLocation]);

  return (
    <LocationContext.Provider
      value={{
        selectedLocation,
        availableLocations,
        isLoadingLocations,
        locationError,
        isLocationModalOpen,
        openLocationModal: () => setIsLocationModalOpen(true),
        closeLocationModal: () => setIsLocationModalOpen(false),
        setSelectedLocation,
        refreshLocations,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext(): LocationContextValue {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocationContext must be used within a LocationProvider');
  }
  return context;
}
