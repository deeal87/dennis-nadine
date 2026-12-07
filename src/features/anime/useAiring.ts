import { useEffect, useState } from 'react';
import type { Anime } from '@/types/models';
import { fetchAiring, type Airing } from './anilist';

/** Next airing episode for each of the given (watched) anime. */
export function useAiring(anime: readonly Anime[]): Record<string, Airing> {
  const [airing, setAiring] = useState<Record<string, Airing>>({});
  const key = anime.map((a) => `${a.id}:${a.title}`).join('|');
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    void fetchAiring(anime, controller.signal).then((result) => !controller.signal.aborted && setAiring(result));
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return airing;
}
