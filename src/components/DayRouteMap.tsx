import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, Navigation } from 'lucide-react';
import type { DayPlan, RouteStop } from '../data/itinerary';

interface DayRouteMapProps {
  day: DayPlan;
  activeStopOrder: number | null;
  onSelectStop: (order: number | null) => void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function createNumberedMarkerIcon(order: number, isActive: boolean): L.DivIcon {
  const bg = isActive ? '#1D6A5E' : '#0F2942';
  const ring = isActive ? '0 0 0 4px rgba(29, 106, 94, 0.25)' : '0 2px 6px rgba(15, 41, 66, 0.32)';
  const size = isActive ? 34 : 28;
  const fontSize = isActive ? 14 : 12;

  return L.divIcon({
    className: 'fam-map-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 2],
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${bg};
      color:#ffffff;
      border:2px solid #ffffff;
      box-shadow:${ring};
      display:flex;
      align-items:center;
      justify-content:center;
      font-weight:700;
      font-size:${fontSize}px;
      font-variant-numeric:tabular-nums;
      transition:transform 150ms ease;
    ">${order}</div>`,
  });
}

export function DayRouteMap({ day, activeStopOrder, onSelectStop }: DayRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());
  const boundsRef = useRef<L.LatLngBounds | null>(null);
  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;

  const [tileOffline, setTileOffline] = useState(false);

  const selectedStop: RouteStop | undefined =
    activeStopOrder != null
      ? day.stops.find((s) => s.order === activeStopOrder)
      : undefined;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setTileOffline(false);

    const map = L.map(el, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    });
    mapRef.current = map;

    let tileLoadedCount = 0;
    let tileErrorCount = 0;

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    });

    tileLayer.on('tileload', () => {
      tileLoadedCount += 1;
      if (tileLoadedCount > 0) {
        setTileOffline(false);
      }
    });

    tileLayer.on('tileerror', () => {
      tileErrorCount += 1;
      if (tileLoadedCount === 0 && tileErrorCount >= 3) {
        setTileOffline(true);
      }
    });

    tileLayer.addTo(map);

    const latLngs: L.LatLngExpression[] = day.stops.map((stop) => [stop.lat, stop.lng]);

    if (latLngs.length > 1) {
      L.polyline(latLngs, {
        color: '#1D6A5E',
        weight: 3.5,
        opacity: 0.85,
        dashArray: day.id === 'D5' ? '7 6' : undefined,
      }).addTo(map);
    }

    const markerMap = new Map<number, L.Marker>();
    day.stops.forEach((stop) => {
      const marker = L.marker([stop.lat, stop.lng], {
        icon: createNumberedMarkerIcon(stop.order, false),
      }).addTo(map);

      marker.bindPopup(
        `<div style="min-width:170px;max-width:230px;">
          <div style="font-size:11px;color:#475569;margin-bottom:2px;">停靠點 ${stop.order} · ${escapeHtml(stop.area)}</div>
          <div style="font-size:14px;font-weight:700;color:#0F2942;margin-bottom:4px;">${escapeHtml(stop.name)}</div>
          <div style="font-size:12px;color:#1D6A5E;font-weight:600;margin-bottom:2px;font-variant-numeric:tabular-nums;">${escapeHtml(stop.time)}</div>
          <div style="font-size:12px;color:#334155;">${escapeHtml(stop.role)}</div>
        </div>`
      );

      marker.on('click', () => {
        onSelectStopRef.current(stop.order);
      });

      markerMap.set(stop.order, marker);
    });
    markersRef.current = markerMap;

    const bounds = L.latLngBounds(latLngs);
    boundsRef.current = bounds;
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    }

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      markerMap.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [day]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker, order) => {
      const isActive = activeStopOrder === order;
      marker.setIcon(createNumberedMarkerIcon(order, isActive));
      marker.setZIndexOffset(isActive ? 500 : 0);
    });

    if (activeStopOrder == null) return;

    const targetStop = day.stops.find((s) => s.order === activeStopOrder);
    const targetMarker = markersRef.current.get(activeStopOrder);
    if (!targetStop) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targetZoom = Math.max(map.getZoom(), 12);
    if (prefersReducedMotion) {
      map.setView([targetStop.lat, targetStop.lng], targetZoom, { animate: false });
    } else {
      map.flyTo([targetStop.lat, targetStop.lng], targetZoom, { duration: 0.45 });
    }

    if (targetMarker) {
      targetMarker.openPopup();
    }
  }, [activeStopOrder, day]);

  const handleResetView = () => {
    onSelectStop(null);
    const map = mapRef.current;
    const bounds = boundsRef.current;
    if (!map || !bounds || !bounds.isValid()) return;
    map.closePopup();
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  };

  return (
    <div className="border border-slate-200 bg-white rounded-xl overflow-hidden">
      {/* Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-2 min-w-0">
          <Navigation className="w-4 h-4 text-[#1D6A5E] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-[#0F2942] truncate">
            當日路線地圖（Leaflet + OpenStreetMap）
          </h3>
        </div>
        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium text-[#0F2942] bg-white border border-slate-300 rounded-lg hover:bg-slate-100 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#1D6A5E]" aria-hidden="true" />
          <span>顯示全線</span>
        </button>
      </div>

      {/* Map Viewport */}
      <div className="relative w-full h-[260px] sm:h-[320px] bg-[#EEF2F5]">
        <div
          ref={containerRef}
          className="w-full h-full z-0"
          aria-label={`${day.shortLabel} 路線地圖`}
        />
        {tileOffline && (
          <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-[400] bg-white/95 border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-700 shadow-sm">
            地圖圖磚暫時無法載入（離線或網路受限），仍可點擊下方停靠點按鈕檢視路線節點與行程資訊。
          </div>
        )}
      </div>

      {day.mapNote && (
        <div className="px-4 py-2.5 bg-amber-50/70 border-t border-amber-200/80 text-xs text-amber-950 leading-relaxed">
          {day.mapNote}
        </div>
      )}

      {/* Stop Order Buttons */}
      <div className="p-4 border-t border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-semibold text-slate-700">
            停靠點順序按鈕（點擊定位地圖）
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            共 {day.stops.length} 個節點
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {day.stops.map((stop) => {
            const isSelected = activeStopOrder === stop.order;
            return (
              <button
                key={stop.order}
                type="button"
                onClick={() => onSelectStop(isSelected ? null : stop.order)}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium border transition-all cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[#0F2942] text-white border-[#0F2942]'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-[#1D6A5E] hover:bg-white'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                    isSelected
                      ? 'bg-[#1D6A5E] text-white'
                      : 'bg-[#0F2942]/10 text-[#0F2942]'
                  }`}
                >
                  {stop.order}
                </span>
                <span className="leading-snug">{stop.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Stop Quick Info */}
        {selectedStop && (
          <div className="mt-3 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1">
              <span className="inline-flex items-center gap-1 font-medium text-[#1D6A5E]">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                停靠點 {selectedStop.order} · {selectedStop.area}
              </span>
              <span className="tabular-nums font-medium text-slate-700">
                {selectedStop.time}
              </span>
            </div>
            <div className="text-sm font-semibold text-[#0F2942]">
              {selectedStop.name}
            </div>
            <div className="text-xs sm:text-sm text-slate-600 mt-1">
              {selectedStop.role}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
