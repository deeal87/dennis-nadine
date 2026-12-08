import { describe, expect, it } from 'vitest';
import { coordsFromMapsUrl } from '@/lib/maps';
import { searchQueries } from './locate';

describe('locating date places', () => {
  it('reads coordinates from Google Maps links', () => {
    expect(coordsFromMapsUrl('https://www.google.com/maps/place/X/@51.1,6.1,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d51.4321!4d6.7654')).toEqual({ lat: 51.4321, lon: 6.7654 });
    expect(coordsFromMapsUrl('https://www.google.com/maps/@51.2,6.8,15z')).toEqual({ lat: 51.2, lon: 6.8 });
    expect(coordsFromMapsUrl('https://maps.google.com/?q=51.5,7.4')).toEqual({ lat: 51.5, lon: 7.4 });
    expect(coordsFromMapsUrl('https://maps.app.goo.gl/abc')).toBeUndefined();
  });

  it('tries the address before name + city and the name alone', () => {
    expect(searchQueries({ name: 'MyWellness', address: 'Musterstraße 1, 47051 Duisburg', city: 'Duisburg' })).toEqual([
      'Musterstraße 1, 47051 Duisburg',
      'MyWellness, Duisburg',
      'MyWellness',
    ]);
    expect(searchQueries({ name: 'Weihnachtsmarkt Dortmund' })).toEqual(['Weihnachtsmarkt Dortmund']);
    expect(searchQueries({ name: 'UCI Kino', city: 'Düsseldorf', address: 'Hammer Str. 31' })).toEqual(['Hammer Str. 31, Düsseldorf', 'UCI Kino, Düsseldorf', 'UCI Kino']);
  });
});
