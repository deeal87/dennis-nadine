import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LoaderCircle, LocateFixed } from 'lucide-react';
import type { DatePlace } from '@/types/models';
import { dateRepository } from '@/data/repositories';
import { useStore } from '@/hooks/useStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { FilterChips } from '@/components/ui/FilterChips';
import { PATHS, withDetail } from '@/app/paths';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import type { FilterDef } from '@/lib/filters';
import { locatePlace } from './locate';

const GERMANY: L.LatLngTuple = [51.16, 10.45];
const FILTERS: readonly FilterDef<DatePlace>[] = [
  { id: 'all', label: 'Alle', matches: () => true },
  { id: 'done', label: 'Erlebt', matches: (p) => p.status === 'done' },
  { id: 'todo', label: 'Geplant', matches: (p) => p.status === 'todo' },
];

const located = (p: DatePlace): p is DatePlace & { lat: number; lon: number } => typeof p.lat === 'number' && typeof p.lon === 'number';

/** Popup content built with DOM nodes – place names are user data, never HTML. */
function popupFor(place: DatePlace, open: () => void): HTMLElement {
  const box = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = place.name;
  const meta = document.createElement('div');
  meta.textContent = [place.status === 'done' ? 'Erlebt' : 'Geplant', place.city, formatDate(place.date)].filter(Boolean).join(' · ');
  meta.style.cssText = 'opacity:.7;font-size:12px;margin:2px 0 6px';
  const link = document.createElement('button');
  link.type = 'button';
  link.textContent = 'Öffnen';
  link.style.cssText = 'font-weight:600;text-decoration:underline';
  link.onclick = open;
  box.append(title, meta, link);
  return box;
}

export default function MapPage() {
  useDocumentTitle('Date-Karte');
  const navigate = useNavigate();
  const { items } = useStore('dates');
  const [filter, setFilter] = useState('all');
  const [locating, setLocating] = useState<{ done: number; total: number } | null>(null);
  const [notFound, setNotFound] = useState<string[]>([]);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markers = useRef(new Map<string, L.CircleMarker>());

  const visible = useMemo(() => items.filter(FILTERS.find((f) => f.id === filter)!.matches), [items, filter]);
  const onMap = visible.filter(located);
  const missing = items.filter((p) => !located(p) && !notFound.includes(p.id));
  const autoRan = useRef(false);

  // Create the map once.
  useEffect(() => {
    if (!container.current || map.current) return;
    const instance = L.map(container.current, { zoomControl: false, attributionControl: true }).setView(GERMANY, 6);
    L.control.zoom({ position: 'bottomright' }).addTo(instance);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(instance);
    layer.current = L.layerGroup().addTo(instance);
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
    };
  }, []);

  // Markers follow the data and the filter.
  useEffect(() => {
    const group = layer.current;
    if (!group || !map.current) return;
    group.clearLayers();
    markers.current.clear();
    const styles = getComputedStyle(document.documentElement);
    for (const place of onMap) {
      const done = place.status === 'done';
      const marker = L.circleMarker([place.lat, place.lon], {
        radius: 8,
        weight: 3,
        color: styles.getPropertyValue('--surface').trim() || '#fff',
        fillColor: done ? styles.getPropertyValue('--chart-nadine').trim() : styles.getPropertyValue('--accent-fill').trim(),
        fillOpacity: 1,
      }).bindPopup(popupFor(place, () => navigate(withDetail(PATHS.dates, place.id))));
      marker.addTo(group);
      markers.current.set(place.id, marker);
    }
    if (onMap.length) map.current.fitBounds(L.latLngBounds(onMap.map((p) => [p.lat, p.lon] as L.LatLngTuple)), { padding: [40, 40], maxZoom: 13 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onMap.map((p) => `${p.id}:${p.lat}:${p.lon}:${p.status}`).join('|')]);

  const locateAll = async () => {
    const queue = missing;
    setLocating({ done: 0, total: queue.length });
    const failed: string[] = [];
    for (const [index, place] of queue.entries()) {
      const hit = await locatePlace(place).catch(() => undefined);
      if (hit) await dateRepository.update(place.id, { lat: hit.lat, lon: hit.lon });
      else failed.push(place.id);
      setLocating({ done: index + 1, total: queue.length });
    }
    setNotFound((prev) => [...prev, ...failed]);
    setLocating(null);
  };

  // Places without a pin are looked up automatically once per visit.
  useEffect(() => {
    if (autoRan.current || missing.length === 0) return;
    autoRan.current = true;
    void locateAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missing.length]);

  const focus = (place: DatePlace) => {
    if (!located(place) || !map.current) return;
    map.current.flyTo([place.lat, place.lon], 14, { duration: 0.6 });
    markers.current.get(place.id)?.openPopup();
  };

  return (
    <>
      <PageHeader emoji="🗺️" kicker="地図" title="Unsere Date-Karte" subtitle="Wo ihr schon wart und wo ihr noch hinwollt." />
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterChips label="Orte filtern" filters={FILTERS} value={filter} onChange={setFilter} items={items} />
          {(missing.length > 0 || locating) && (
            <Button variant="secondary" size="sm" icon={locating ? undefined : LocateFixed} onClick={() => void locateAll()} disabled={!!locating}>
              {locating ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden /> Suche Orte … {locating.done}/{locating.total}
                </>
              ) : (
                `${missing.length} ${missing.length === 1 ? 'Ort' : 'Orte'} erneut suchen`
              )}
            </Button>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div ref={container} className="dn-map relative z-0 h-[60vh] min-h-80 overflow-hidden rounded-2xl border border-line bg-surface-2" role="region" aria-label="Karte" />
          <ul className="flex max-h-[60vh] flex-col overflow-y-auto rounded-2xl border border-line px-3 py-1" aria-label="Orte">
            {visible.length === 0 && <li className="py-6 text-center text-sm text-muted">Noch keine Orte eingetragen.</li>}
            {visible.map((place) => (
              <li key={place.id} className="border-t border-line first:border-t-0">
                <button
                  type="button"
                  onClick={() => (located(place) ? focus(place) : navigate(withDetail(PATHS.dates, place.id)))}
                  className="flex w-full items-center gap-3 py-2.5 text-left transition hover:opacity-75"
                >
                  <span className={cn('size-2.5 shrink-0 rounded-full', place.status === 'done' ? 'bg-[var(--chart-nadine)]' : 'bg-accent')} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{place.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {[place.city, !located(place) && (notFound.includes(place.id) ? 'nicht gefunden – Adresse oder Maps-Link ergänzen' : locating ? 'wird gesucht …' : 'ohne Position')].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted">
          Karte und Ortssuche: OpenStreetMap. Gesucht wird über den Google-Maps-Link, die Adresse, Name + Stadt und zuletzt die Stadt.
        </p>
      </div>
    </>
  );
}
