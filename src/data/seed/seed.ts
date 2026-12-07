import { getOne, putMany } from '../database';
import { withoutChangeTracking } from '../events';
import { settingsRepository } from '../repositories';
import { SEED_ANIME, SEED_TIMELINE } from './initialData';
import { nowIso } from '@/lib/date';
import type { Anime, TimelineEvent } from '@/types/models';

/** Fixed ids and timestamps: every device seeds the same records, so syncing never duplicates them. */
const SEED_TIME = '2026-09-09T00:00:00.000Z';
const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const seedAnime = (): Anime[] => SEED_ANIME.map((a) => ({ ...a, id: `seed-anime-${slug(a.title)}`, createdAt: SEED_TIME, updatedAt: SEED_TIME }));
export const seedTimeline = (): TimelineEvent[] =>
  SEED_TIMELINE.map((t) => ({ ...t, id: `seed-timeline-${t.date}`, createdAt: SEED_TIME, updatedAt: SEED_TIME }));

let seeding: Promise<void> | null = null;

/** Writes the initial data exactly once per database (idempotent, safe under StrictMode). */
export function ensureSeeded(): Promise<void> {
  seeding ??= (async () => {
    const settings = await settingsRepository.get();
    if (settings.seededAt) return;
    // Seeds are not local edits: they must not overwrite or duplicate what other devices saved.
    const fresh = async <T extends { id: string }>(store: 'anime' | 'timeline', items: T[]): Promise<T[]> => {
      const exists = await Promise.all(items.map((item) => getOne(store, item.id)));
      return items.filter((_, index) => !exists[index]);
    };
    await withoutChangeTracking(async () => {
      await putMany('anime', await fresh('anime', seedAnime()));
      await putMany('timeline', await fresh('timeline', seedTimeline()));
    });
    await settingsRepository.update({ seededAt: nowIso() });
  })().catch((error: unknown) => {
    seeding = null;
    throw error;
  });
  return seeding;
}
