import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import type { Theatre } from '../../types';

interface TheatreMapProps {
  theatres: Theatre[];
  selectedTheatreId?: string;
  onSelectTheatre?: (theatre: Theatre) => void;
  heightClass?: string;
}

export function TheatreMap({
  theatres,
  selectedTheatreId,
  onSelectTheatre,
  heightClass = 'h-[420px] lg:h-[540px]',
}: TheatreMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const mappableTheatres = useMemo(
    () =>
      theatres.filter(
        (t) =>
          typeof t.latitude === 'number' &&
          typeof t.longitude === 'number' &&
          Number.isFinite(t.latitude) &&
          Number.isFinite(t.longitude),
      ),
    [theatres],
  );

  useEffect(() => {
    if (!mapContainerRef.current || mappableTheatres.length === 0) return;

    if (!mapRef.current) {
      const first = mappableTheatres[0];
      const map = L.map(mapContainerRef.current, {
        center: [first.latitude!, first.longitude!],
        zoom: 12,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    const bounds = L.latLngBounds([]);

    mappableTheatres.forEach((theatre) => {
      const lat = theatre.latitude!;
      const lng = theatre.longitude!;
      const isSelected = theatre.id === selectedTheatreId;

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 10 : 7,
        color: isSelected ? '#55B9FF' : '#159CF4',
        weight: isSelected ? 3 : 2,
        fillColor: isSelected ? '#159BF2' : '#0879D9',
        fillOpacity: 0.92,
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'space-y-1 text-xs';
      const title = document.createElement('p');
      title.className = 'font-bold text-[#F4F7FC] text-sm';
      title.textContent = theatre.name;
      const addr = document.createElement('p');
      addr.className = 'text-[#A6B5C9]';
      addr.textContent = theatre.address;
      popupEl.appendChild(title);
      popupEl.appendChild(addr);

      marker.bindPopup(popupEl);
      marker.on('click', () => {
        if (onSelectTheatre) onSelectTheatre(theatre);
      });
      marker.addTo(layerGroup);
      bounds.extend([lat, lng]);
    });

    if (mappableTheatres.length === 1) {
      map.setView([mappableTheatres[0].latitude!, mappableTheatres[0].longitude!], 14);
    } else if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [32, 32] });
    }
  }, [mappableTheatres, selectedTheatreId, onSelectTheatre]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  if (mappableTheatres.length === 0) {
    return (
      <div
        className={`flex w-full items-center justify-center rounded-2xl border border-[rgba(120,170,220,0.16)] bg-cx-surface p-6 text-center ${heightClass}`}
      >
        <div>
          <p className="font-heading text-base font-bold text-cx-text">
            Map Coordinates Unavailable
          </p>
          <p className="mt-1 text-xs text-cx-secondary">
            Geographical coordinates were not provided for these venues.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[rgba(120,170,220,0.2)] bg-cx-surface">
      <div ref={mapContainerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}
