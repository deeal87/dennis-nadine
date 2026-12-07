import { useCallback } from 'react';
import type { Anime } from '@/types/models';
import { animeRepository } from '@/data/repositories';
import { useToast } from '@/components/ui/Toast';
import { todayIso } from '@/lib/date';
import { nextEpisode } from './progress';

/** Marks the next episode as watched, with a short confirmation. */
export function useNextEpisode(): (anime: Anime) => Promise<void> {
  const toast = useToast();
  return useCallback(
    async (anime: Anime) => {
      const changes = nextEpisode(anime, todayIso());
      try {
        await animeRepository.update(anime.id, changes);
        toast({
          message:
            changes.status === 'completed'
              ? `„${anime.title}“ fertig geschaut`
              : `Folge ${changes.episodesWatched}${anime.episodes ? ` von ${anime.episodes}` : ''} gesehen`,
        });
      } catch {
        toast({ tone: 'error', message: 'Folge konnte nicht gespeichert werden.' });
      }
    },
    [toast],
  );
}
