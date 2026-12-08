/**
 * Finds coordinates for a saved date place, trying the most precise source
 * first: coordinates in its Google Maps link (short links are expanded),
 * then the address, then name + city, then the name alone and finally the city.
 */
import type { DatePlace } from '@/types/models';
import { settingsRepository } from '@/data/repositories';
import { coordsFromMapsUrl, extractMapsQuery, isShortMapsLink, type LatLon } from '@/lib/maps';
import { geocodeAddress } from '../discover/nominatim';
import { expandMapsLink } from '../sync/api';

export interface Located extends LatLon {
  /** Only the town was found – the pin sits in its centre. */
  approximate?: boolean;
}

/** Search texts in the order they're tried (deduplicated). */
export function searchQueries(place: Pick<DatePlace, 'name' | 'address' | 'city'>, mapsQuery?: string): string[] {
  const { name, address, city } = place;
  const withCity = (text: string) => (city && !text.toLowerCase().includes(city.toLowerCase()) ? `${text}, ${city}` : text);
  const candidates = [mapsQuery && withCity(mapsQuery), address && withCity(address), city && `${name}, ${city}`, name];
  return [...new Set(candidates.filter((q): q is string => !!q && q.trim().length > 2))];
}

export async function locatePlace(place: DatePlace): Promise<Located | undefined> {
  let link = place.mapsUrl;
  if (link && isShortMapsLink(link)) {
    const { apiKey } = await settingsRepository.get();
    link = (apiKey && (await expandMapsLink(apiKey, link).catch(() => null))) || link;
  }
  const fromLink = coordsFromMapsUrl(link);
  if (fromLink) return fromLink;

  // A coordinate-looking query ("51.4,6.7") is already handled above; names from the link are searched.
  const linkQuery = extractMapsQuery(link);
  for (const query of searchQueries(place, linkQuery && !/^-?\d/.test(linkQuery) ? linkQuery : undefined)) {
    const hit = await geocodeAddress(query).catch(() => undefined);
    if (hit) return hit;
  }
  if (place.city) {
    const town = await geocodeAddress(place.city).catch(() => undefined);
    if (town) return { ...town, approximate: true };
  }
  return undefined;
}
