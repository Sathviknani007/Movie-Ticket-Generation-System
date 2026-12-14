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
  heightClass = 'h-80',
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
        radius: isSelected ? 10 : 8,
        color: isSelected ? '#ffffff' : '#dc2626',
        weight: 2,
        fillColor: '#dc2626',
        fillOpacity: 0.9,
      });

      const popupEl = document.createElement('div');
      popupEl.className = 'space-y-1 text-xs';
      const title = document.createElement('p');
      title.className = 'font-bold text-white text-sm';
      title.textContent = theatre.name;
      const addr = document.createElement('p');
      addr.className = 'text-zinc-300';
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
    return null;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-cinema-border bg-cinema-surface">
      <div ref={mapContainerRef} className={`w-full ${heightClass}`} />
    </div>
  );
}
