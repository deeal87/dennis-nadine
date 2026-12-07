/** Episode progress ("Weiterschauen") for anime. */
import type { Anime } from '@/types/models';

export interface Progress {
  watched: number;
  total?: number;
  /** 0–1, only when the total is known. */
  ratio?: number;
}

export function clampWatched(watched: number | undefined, total: number | undefined): number | undefined {
  if (watched === undefined || watched <= 0) return undefined;
  return total ? Math.min(watched, total) : watched;
}

export function progressOf(anime: Pick<Anime, 'episodes' | 'episodesWatched' | 'status'>): Progress | null {
  const watched = anime.status === 'completed' ? (anime.episodes ?? anime.episodesWatched ?? 0) : (anime.episodesWatched ?? 0);
  if (!watched && anime.status !== 'watching') return null;
  const total = anime.episodes || undefined;
  return { watched, total, ratio: total ? Math.min(1, watched / total) : undefined };
}

/** "Next episode": counts up, starts watching, and finishes the anime on its last episode. */
export function nextEpisode(anime: Anime, today: string): Partial<Anime> {
  const watched = (anime.episodesWatched ?? 0) + 1;
  if (anime.episodes && watched >= anime.episodes) {
    return { episodesWatched: anime.episodes, status: 'completed', watchedAt: anime.watchedAt ?? today };
  }
  return { episodesWatched: watched, status: 'watching' };
}

/** Currently watched anime, most recently touched first. */
export function continueWatching(anime: readonly Anime[]): Anime[] {
  return anime.filter((a) => a.status === 'watching').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
