import { describe, expect, it } from 'vitest';
import type { Anime } from '@/types/models';
import { SEED_ANIME } from '@/data/seed/initialData';
import { canonical, changesToApply, emptyPayload, hasOwnData, mergePayloads, type SyncPayload } from './merge';

const SEED = '2026-09-09T00:00:00.000Z';
const anime = (id: string, title: string, updatedAt: string, createdAt = updatedAt): Anime =>
  ({ id, title, genres: [], status: 'planned', createdAt, updatedAt }) as Anime;
const payload = (items: Anime[], deletions: SyncPayload['deletions'] = []): SyncPayload => {
  const p = emptyPayload();
  p.stores.anime = items;
  p.deletions = deletions;
  return p;
};
const NOW = Date.parse('2026-12-01T00:00:00Z');

describe('mergePayloads', () => {
  it('keeps the newer copy of each record', () => {
    const merged = mergePayloads(payload([anime('a', 'Alt', '2026-10-01T00:00:00Z')]), payload([anime('a', 'Neu', '2026-11-01T00:00:00Z')]), NOW);
    expect(merged.stores.anime.map((a) => a.title)).toEqual(['Neu']);
  });

  it('lets a deletion beat older edits but not newer ones', () => {
    const del = { id: 'anime:a', store: 'anime' as const, entityId: 'a', deletedAt: '2026-11-01T00:00:00Z' };
    expect(mergePayloads(payload([anime('a', 'X', '2026-10-01T00:00:00Z')]), payload([], [del]), NOW).stores.anime).toEqual([]);
    expect(mergePayloads(payload([anime('a', 'X', '2026-11-02T00:00:00Z')]), payload([], [del]), NOW).stores.anime).toHaveLength(1);
  });

  it('forgets very old deletions', () => {
    const old = { id: 'anime:a', store: 'anime' as const, entityId: 'a', deletedAt: '2026-01-01T00:00:00Z' };
    expect(mergePayloads(payload([]), payload([], [old]), NOW).deletions).toEqual([]);
  });

  it('drops untouched starter entries that exist under another id', () => {
    const merged = mergePayloads(payload([anime('seed-anime-one-piece', 'One Piece', SEED)]), payload([anime('x', 'One Piece', '2026-10-01T00:00:00Z')]), NOW);
    expect(merged.stores.anime.map((a) => a.id)).toEqual(['x']);
  });
});

describe('helpers', () => {
  it('canonical ignores order', () => {
    const a = anime('a', 'A', SEED);
    const b = anime('b', 'B', SEED);
    expect(canonical(payload([a, b]))).toBe(canonical(payload([b, a])));
  });

  it('computes local puts and deletes with the expected versions', () => {
    const local = payload([anime('a', 'A', '2026-10-01T00:00:00Z'), anime('b', 'B', '2026-10-01T00:00:00Z')]);
    const merged = payload([anime('a', 'A2', '2026-11-01T00:00:00Z')]);
    const { puts, deletes } = changesToApply(local, merged);
    expect(puts).toEqual([{ store: 'anime', value: merged.stores.anime[0], expected: '2026-10-01T00:00:00Z' }]);
    expect(deletes).toEqual([{ store: 'anime', id: 'b', expected: '2026-10-01T00:00:00Z' }]);
  });

  it('treats only starter data as "no own data"', () => {
    const starter = SEED_ANIME[0]!.title;
    expect(hasOwnData(payload([anime('seed-anime-x', starter, SEED), anime('random-id', starter, '2026-01-01T00:00:00Z')]))).toBe(false);
    expect(hasOwnData(payload([anime('seed-anime-x', starter, '2026-10-01T00:00:00Z', SEED)]))).toBe(true);
    expect(hasOwnData(payload([anime('mine', 'Frieren', SEED)]))).toBe(true);
  });
});
