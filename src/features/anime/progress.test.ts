import { describe, expect, it } from 'vitest';
import type { Anime } from '@/types/models';
import { clampWatched, continueWatching, nextEpisode, progressOf } from './progress';

const anime = (extra: Partial<Anime>): Anime => ({ id: 'a', title: 'A', genres: [], status: 'planned', createdAt: 'x', updatedAt: '2026-01-01', ...extra });

describe('anime progress', () => {
  it('shows progress for watching and completed anime', () => {
    expect(progressOf(anime({ status: 'watching', episodes: 12, episodesWatched: 3 }))).toEqual({ watched: 3, total: 12, ratio: 0.25 });
    expect(progressOf(anime({ status: 'completed', episodes: 12 }))).toMatchObject({ watched: 12, ratio: 1 });
    expect(progressOf(anime({ status: 'planned' }))).toBeNull();
  });

  it('counts the next episode and finishes on the last one', () => {
    expect(nextEpisode(anime({ status: 'planned', episodes: 12 }), '2026-12-07')).toEqual({ episodesWatched: 1, status: 'watching' });
    expect(nextEpisode(anime({ status: 'watching', episodes: 12, episodesWatched: 11 }), '2026-12-07')).toEqual({
      episodesWatched: 12,
      status: 'completed',
      watchedAt: '2026-12-07',
    });
  });

  it('clamps and orders', () => {
    expect(clampWatched(20, 12)).toBe(12);
    expect(clampWatched(0, 12)).toBeUndefined();
    const list = continueWatching([anime({ id: 'old', status: 'watching' }), anime({ id: 'new', status: 'watching', updatedAt: '2026-05-01' }), anime({ id: 'p' })]);
    expect(list.map((a) => a.id)).toEqual(['new', 'old']);
  });
});
