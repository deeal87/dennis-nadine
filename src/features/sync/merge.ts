/**
 * Record-level merge of two copies of the shared state. Every record carries
 * `updatedAt`; the newer copy wins, deletions are remembered and win over
 * older edits. Two people can therefore edit different things at the same
 * time without losing anything.
 */
import { SYNCED_STORES, type StoreMap, type SyncedStore } from '@/data/database';
import type { Deletion } from '@/types/models';
import { normalizeText } from '@/lib/text';
import { SEED_ANIME, SEED_TIMELINE } from '@/data/seed/initialData';

export type SyncStores = { [S in SyncedStore]: StoreMap[S][] };

export interface SyncPayload {
  format: 2;
  stores: SyncStores;
  deletions: Deletion[];
}

type Versioned = { id: string; updatedAt: string };

/** Deletions older than this are forgotten (every device has long seen them). */
const DELETION_TTL_MS = 180 * 24 * 60 * 60 * 1000;
const SEED_TIME = '2026-09-09T00:00:00.000Z';

export function emptyPayload(): SyncPayload {
  return { format: 2, stores: Object.fromEntries(SYNCED_STORES.map((s) => [s, []])) as unknown as SyncStores, deletions: [] };
}

function mergeList<T extends Versioned>(local: readonly T[], remote: readonly T[]): T[] {
  const byId = new Map(remote.map((record) => [record.id, record]));
  for (const record of local) {
    const other = byId.get(record.id);
    if (!other || record.updatedAt > other.updatedAt) byId.set(record.id, record);
  }
  return [...byId.values()];
}

/**
 * Untouched starter records (fixed seed ids) are dropped when the same anime /
 * moment already exists under another id – older devices seeded with random ids.
 */
function dropRedundantSeeds(stores: SyncStores): void {
  const isSeed = (r: Versioned & { createdAt: string }) => r.id.startsWith('seed-') && r.createdAt === SEED_TIME && r.updatedAt === SEED_TIME;
  const animeTitles = new Set(stores.anime.filter((a) => !a.id.startsWith('seed-')).map((a) => normalizeText(a.title)));
  stores.anime = stores.anime.filter((a) => !(isSeed(a) && animeTitles.has(normalizeText(a.title))));
  const moments = new Set(stores.timeline.filter((t) => !t.id.startsWith('seed-')).map((t) => `${t.date}|${normalizeText(t.title)}`));
  stores.timeline = stores.timeline.filter((t) => !(isSeed(t) && moments.has(`${t.date}|${normalizeText(t.title)}`)));
}

export function mergePayloads(local: SyncPayload, remote: SyncPayload, now = Date.now()): SyncPayload {
  const deletions = new Map<string, Deletion>();
  for (const d of [...remote.deletions, ...local.deletions]) {
    const other = deletions.get(d.id);
    if (!other || d.deletedAt > other.deletedAt) deletions.set(d.id, d);
  }
  const stores = {} as Record<SyncedStore, Versioned[]>;
  for (const store of SYNCED_STORES) {
    const merged = mergeList<Versioned>(local.stores[store] as Versioned[], remote.stores[store] as Versioned[]);
    stores[store] = merged.filter((record) => {
      const deleted = deletions.get(`${store}:${record.id}`);
      return !deleted || deleted.deletedAt < record.updatedAt;
    });
  }
  const result = stores as unknown as SyncStores;
  dropRedundantSeeds(result);
  return {
    format: 2,
    stores: result,
    deletions: [...deletions.values()].filter((d) => now - Date.parse(d.deletedAt) < DELETION_TTL_MS),
  };
}

/** Stable serialization, to tell whether two states differ. */
export function canonical(payload: SyncPayload): string {
  const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const sortKeys = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(sortKeys)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.entries(value)
              .filter(([, v]) => v !== undefined)
              .sort(([a], [b]) => (a < b ? -1 : 1))
              .map(([k, v]) => [k, sortKeys(v)]),
          )
        : value;
  return JSON.stringify(
    sortKeys({
      stores: Object.fromEntries(SYNCED_STORES.map((s) => [s, [...(payload.stores[s] as Versioned[])].sort(byId)])),
      deletions: [...payload.deletions].sort(byId),
    }),
  );
}

export interface LocalChanges {
  puts: Array<{ store: SyncedStore | 'deletions'; value: Versioned; expected: string | undefined }>;
  deletes: Array<{ store: SyncedStore | 'deletions'; id: string; expected: string | undefined }>;
}

/** What has to change locally so the local copy equals the merged state. */
export function changesToApply(local: SyncPayload, merged: SyncPayload): LocalChanges {
  const changes: LocalChanges = { puts: [], deletes: [] };
  const sections: Array<[SyncedStore | 'deletions', Versioned[], Versioned[]]> = [
    ...SYNCED_STORES.map((s) => [s, local.stores[s] as Versioned[], merged.stores[s] as Versioned[]] as [SyncedStore, Versioned[], Versioned[]]),
    [
      'deletions',
      local.deletions.map((d) => ({ ...d, updatedAt: d.deletedAt })),
      merged.deletions.map((d) => ({ ...d, updatedAt: d.deletedAt })),
    ],
  ];
  const strip = (v: Versioned) => {
    if (!('deletedAt' in v)) return v;
    const { updatedAt: _ignored, ...rest } = v as Versioned & { deletedAt: string };
    return rest as unknown as Versioned;
  };
  for (const [store, before, after] of sections) {
    const old = new Map(before.map((r) => [r.id, r]));
    const next = new Map(after.map((r) => [r.id, r]));
    for (const [id, record] of next) {
      const previous = old.get(id);
      if (!previous || JSON.stringify(previous) !== JSON.stringify(record)) changes.puts.push({ store, value: strip(record), expected: expectedOf(previous) });
    }
    for (const [id, previous] of old) if (!next.has(id)) changes.deletes.push({ store, id, expected: expectedOf(previous) });
  }
  return changes;
}

/** The stored record's updatedAt (deletion records have deletedAt instead). */
function expectedOf(record: Versioned | undefined): string | undefined {
  if (!record) return undefined;
  return 'deletedAt' in record ? undefined : record.updatedAt;
}

const STARTER_TITLES = new Set([...SEED_ANIME, ...SEED_TIMELINE].map((item) => normalizeText(item.title)));

/** Never-edited starter entry (fixed seed id, or a random id from older versions). */
function isStarter(record: { title: string; createdAt: string; updatedAt: string }): boolean {
  return record.createdAt === record.updatedAt && STARTER_TITLES.has(normalizeText(record.title));
}

/** True when the state holds more than the untouched starter data. */
export function hasOwnData(payload: SyncPayload): boolean {
  const { anime, timeline, rankings, ...rest } = payload.stores;
  return (
    Object.values(rest).some((items) => items.length > 0) ||
    [...anime, ...timeline].some((record) => !isStarter(record)) ||
    rankings.some((r) => r.itemIds.length > 0)
  );
}
