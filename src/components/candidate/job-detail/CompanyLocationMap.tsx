import { useEffect, useRef, useState } from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { CompanyMapPoint } from '../../../api/geoapify';
import { useLanguage } from '../../../i18n/language';

export default function CompanyLocationMap({ apiKey, point }: { apiKey: string; point: CompanyMapPoint }) {
  const { t } = useLanguage();
  const container = useRef<HTMLDivElement>(null);
  const [tileError, setTileError] = useState(false);
  const { lat, lon, label, precision } = point;
  const zoomInTitle = t('Phóng to');
  const zoomOutTitle = t('Thu nhỏ');

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const zoom = precision === 'address' ? 17 : precision === 'street' ? 15 : 12;
    const map = L.map(element, { zoomControl: false, attributionControl: false, scrollWheelZoom: false })
      .setView([lat, lon], zoom);
    L.control.zoom({ zoomInTitle, zoomOutTitle }).addTo(map);
    const tiles = L.tileLayer(
      `https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(apiKey)}`,
      { maxZoom: 20, updateWhenIdle: true, keepBuffer: 1 },
    );
    const reportTileError = () => setTileError(true);
    tiles.on('tileerror', reportTileError).addTo(map);

    if (precision === 'address') {
      const tooltip = document.createElement('span');
      tooltip.textContent = label;
      L.circleMarker([lat, lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#e11d48', fillOpacity: 1 })
        .bindTooltip(tooltip, { direction: 'top' }).addTo(map);
    }

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      map.invalidateSize({ pan: false, animate: false });
    });
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      tiles.off('tileerror', reportTileError);
      map.remove();
    };
  }, [apiKey, lat, lon, label, precision, zoomInTitle, zoomOutTitle]);

  return <figure className="overflow-hidden rounded-xl border border-outline-variant/50">
    <div ref={container} role="region" aria-label={t('Bản đồ địa điểm công ty')}
      className="relative isolate z-0 h-52 w-full bg-surface-container" />
    <figcaption className="space-y-1 border-t border-outline-variant/50 px-2.5 py-2 text-xs text-on-surface-variant">
      {tileError && <p role="status">{t('Chưa tải được đầy đủ nền bản đồ.')}</p>}
      <div className="flex flex-wrap gap-x-2">
        <a className="underline" href="https://www.geoapify.com/" target="_blank" rel="noopener noreferrer">Geoapify</a>
        <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
      </div>
    </figcaption>
  </figure>;
}
