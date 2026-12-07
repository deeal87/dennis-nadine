import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Anime } from '@/types/models';
import { airingLabel, fetchAiring, fetchRecommendations, tasteGenres } from './anilist';

const anime = (id: string, extra: Partial<Anime>): Anime => ({ id, title: id, genres: [], status: 'planned', createdAt: 'x', updatedAt: 'x', ...extra });

describe('AniList', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('derives favourite genres from what you liked', () => {
    const list = [
      anime('a', { genres: ['Romance', 'Comedy'], status: 'completed', dennisRating: 5, nadineRating: 5 }),
      anime('b', { genres: ['Abenteuer'], status: 'planned' }),
      anime('c', { genres: ['Romantik', 'Drama'], status: 'watching' }),
    ];
    expect(tasteGenres(list)).toEqual(['Romance', 'Comedy']);
  });

  it('reads next episodes from one batched request', async () => {
    const fetchMock = vi.fn(async () => Response.json({ data: { m0: { nextAiringEpisode: { episode: 8, airingAt: 1_800_000_000 } }, m1: { nextAiringEpisode: null } } }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await fetchAiring([anime('x', { title: 'Frieren Test' }), anime('y', { title: 'Done Show' })]);
    expect(result).toEqual({ x: { episode: 8, airingAt: 1_800_000_000_000 } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(airingLabel({ episode: 8, airingAt: Date.now() + 3 * 86_400_000 })).toBe('Folge 8 in 3 Tagen');
  });

  it('recommends anime you do not have yet', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({
        data: {
          Page: {
            media: [
              { id: 1, title: { english: 'Your Name.' }, genres: ['Romance', 'Drama'], averageScore: 85 },
              { id: 2, title: { english: 'Kimi Test' }, genres: ['Romance'], averageScore: 80 },
            ],
          },
        },
      }),
    );
    const recs = await fetchRecommendations([anime('your name', { title: 'Your Name.', genres: ['Romance'], status: 'completed' })]);
    expect(recs.map((r) => r.title)).toEqual(['Kimi Test']);
    expect(recs[0]!.genres).toEqual(['Romantik']);
  });
});
