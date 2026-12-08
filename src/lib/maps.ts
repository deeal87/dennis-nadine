/**
 * Google Maps link helpers – no API key required. The optional map preview uses
 * the keyless "output=embed" page and is only loaded on user request.
 */
import { toSafeUrl } from './url';

export function isGoogleMapsUrl(value?: string): boolean {
  const safe = toSafeUrl(value);
  if (!safe) return false;
  const url = new URL(safe);
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'maps.app.goo.gl') return true;
  if (host === 'goo.gl') return url.pathname.startsWith('/maps');
  return /^(maps\.)?google\.[a-z.]+$/.test(host) && (host.startsWith('maps.') || url.pathname.startsWith('/maps'));
}

/** Extracts something a map can be centred on: coordinates, a place name or a query. */
export function extractMapsQuery(value?: string): string | undefined {
  const safe = toSafeUrl(value);
  if (!safe || !isGoogleMapsUrl(safe)) return undefined;
  const url = new URL(safe);
  const param = url.searchParams.get('q') ?? url.searchParams.get('query') ?? url.searchParams.get('destination');
  if (param) return param;
  const place = url.pathname.match(/\/place\/([^/]+)/)?.[1];
  if (place) return decodeURIComponent(place.replace(/\+/g, ' '));
  const coords = url.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coords) return `${coords[1]},${coords[2]}`;
  const search = url.pathname.match(/\/search\/([^/]+)/)?.[1];
  return search ? decodeURIComponent(search.replace(/\+/g, ' ')) : undefined;
}

export function mapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsEmbedUrl(query: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

/** Best link to open for a place: the stored Maps URL, otherwise a search for its address. */
export function resolveMapsLink(mapsUrl?: string, address?: string): string | undefined {
  const safe = toSafeUrl(mapsUrl);
  if (safe) return safe;
  return address?.trim() ? mapsSearchUrl(address.trim()) : undefined;
}

export interface LatLon {
  lat: number;
  lon: number;
}

function valid(lat: number, lon: number): LatLon | undefined {
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0) ? { lat, lon } : undefined;
}

/**
 * Coordinates inside a (long) Google Maps link. The exact place marker
 * (!3d…!4d…) wins over the map centre (@lat,lon) and query parameters.
 */
export function coordsFromMapsUrl(value?: string): LatLon | undefined {
  if (!value) return undefined;
  let text = value;
  try {
    text = decodeURIComponent(value);
  } catch {
    // keep the raw value
  }
  const place = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (place) return valid(+place[1]!, +place[2]!);
  const query = text.match(/[?&](?:q|query|ll|destination|center)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
  if (query) return valid(+query[1]!, +query[2]!);
  const centre = text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (centre) return valid(+centre[1]!, +centre[2]!);
  return undefined;
}

/** Short share links (maps.app.goo.gl) need to be expanded before they reveal anything. */
export function isShortMapsLink(value?: string): boolean {
  const safe = toSafeUrl(value);
  if (!safe) return false;
  const url = new URL(safe);
  return url.hostname === 'maps.app.goo.gl' || (url.hostname === 'goo.gl' && url.pathname.startsWith('/maps'));
}
