import { describe, expect, it } from 'vitest';
import type { Anime, BucketItem, DatePlace } from '@/types/models';
import { availableYears, collectMoments, contributions, highlights, momentsOverTime, niceMax, ratingMatch, topGenres, type WorldData } from './insights';

const base = (id: string, at = '2026-05-01T10:00:00.000Z') => ({ id, createdAt: at, updatedAt: at });
const world = (patch: Partial<WorldData>): WorldData => ({ anime: [], dates: [], memories: [], bucket: [], timeline: [], recipes: [], funkos: [], lego: [], ...patch });

const anime = (id: string, extra: Partial<Anime>): Anime => ({ ...base(id), title: id, genres: [], status: 'planned', ...extra });
const date = (id: string, extra: Partial<DatePlace>): DatePlace => ({ ...base(id), name: id, category: 'place', status: 'done', tags: [], ...extra });

describe('insights', () => {
  const data = world({
    anime: [
      anime('a', { status: 'completed', watchedAt: '2026-03-04', genres: ['Action', 'Fantasy', 'Abenteuer'], dennisRating: 5, nadineRating: 4, updatedBy: 'nadine' }),
      anime('b', { status: 'planned', genres: ['Fantasy', 'Adventure'] }),
    ],
    dates: [date('d', { date: '2025-12-24', dennisRating: 3, nadineRating: 3, updatedBy: 'dennis' }), date('e', { status: 'todo', date: '2026-01-01' })],
    bucket: [{ ...base('x'), title: 'Kyoto', category: 'reisen', priority: 'high', done: true, date: '2026-03-20' } satisfies BucketItem],
  });
  const moments = collectMoments(data);

  it('collects only things that happened', () => {
    expect(moments.map((m) => `${m.kind}@${m.date}`).sort()).toEqual(['anime@2026-03-04', 'bucket@2026-03-20', 'date@2025-12-24']);
  });

  it('lists years newest first, including the current one', () => {
    expect(availableYears(moments, new Date('2027-02-01'))).toEqual(['2027', '2026', '2025']);
  });

  it('builds twelve months with a breakdown', () => {
    const months = momentsOverTime(moments, '2026');
    expect(months).toHaveLength(12);
    expect(months[2]).toMatchObject({ short: 'Mär', total: 2 });
    expect(months[2]!.parts.map((p) => p.label).sort()).toEqual(['Anime geschaut', 'Träume erfüllt']);
    expect(momentsOverTime(moments, 'all').map((b) => [b.key, b.total])).toEqual([['2025', 1], ['2026', 2]]);
  });

  it('counts highlights and contributions per period', () => {
    expect(highlights(data, moments, '2026')).toMatchObject({ total: 2, byKind: { anime: 1, bucket: 1, date: 0 } });
    expect(contributions(data, 'all')).toEqual({ dennis: 1, nadine: 1 });
  });

  it('ranks genres and compares ratings', () => {
    expect(topGenres(data.anime, '2026')).toEqual([{ label: 'Abenteuer', value: 2 }, { label: 'Fantasy', value: 2 }, { label: 'Action', value: 1 }]);
    expect(ratingMatch(data, 'all')).toMatchObject({ pairs: 2, dennis: 4, nadine: 3.5, agreement: 88 });
    expect(ratingMatch(world({}), 'all')).toBeNull();
  });

  it('rounds axis maxima to clean numbers', () => {
    expect([0, 3, 7, 13, 26, 140].map(niceMax)).toEqual([1, 3, 10, 20, 50, 200]);
  });
});
