import { useMemo } from 'react';
import { Link } from 'react-router';
import { useStore } from '@/hooks/useStore';
import { PATHS, withDetail } from '@/app/paths';
import { COUPLE } from '@/data/seed/initialData';
import { relativeTime } from '@/lib/date';
import { cn } from '@/lib/cn';
import { STORE_LABELS } from '../settings/storeLabels';
import type { BaseEntity } from '@/types/models';

const MAX_ITEMS = 6;

/** Stores shown in the feed and where an entry opens. */
const FEED_STORES = {
  anime: (id: string) => withDetail(PATHS.anime, id),
  recipes: PATHS.recipe,
  dates: (id: string) => withDetail(PATHS.dates, id),
  funkos: (id: string) => withDetail(PATHS.funkos, id),
  lego: (id: string) => withDetail(PATHS.lego, id),
  memories: (id: string) => withDetail(PATHS.memories, id),
  timeline: (id: string) => withDetail(PATHS.timeline, id),
  bucket: (id: string) => withDetail(PATHS.bucket, id),
} as const;
type FeedStore = keyof typeof FEED_STORES;

interface FeedEntry {
  key: string;
  store: FeedStore;
  label: string;
  href: string;
  entity: BaseEntity;
}

function useFeedStore<S extends FeedStore>(store: S): FeedEntry[] {
  const { items } = useStore(store);
  return useMemo(
    () =>
      items
        .filter((item) => item.updatedBy)
        .map((item) => ({
          key: `${store}:${item.id}`,
          store,
          label: 'title' in item ? item.title : item.name,
          href: FEED_STORES[store](item.id),
          entity: item,
        })),
    [items, store],
  );
}

/** "Was gibt's Neues?" – the latest edits by Baby & Babe, across all sections. */
export function ActivityFeed() {
  const lists = [
    useFeedStore('anime'),
    useFeedStore('recipes'),
    useFeedStore('dates'),
    useFeedStore('funkos'),
    useFeedStore('lego'),
    useFeedStore('memories'),
    useFeedStore('timeline'),
    useFeedStore('bucket'),
  ];
  const entries = lists
    .flat()
    .sort((a, b) => b.entity.updatedAt.localeCompare(a.entity.updatedAt))
    .slice(0, MAX_ITEMS);
  if (entries.length === 0) return null;

  return (
    <section className="card flex flex-col gap-3 p-5 sm:p-6" aria-labelledby="activity-title">
      <h2 id="activity-title" className="text-xl font-semibold">
        🔔 Zuletzt bei euch
      </h2>
      <ul className="flex flex-col gap-1">
        {entries.map(({ key, store, label, href, entity }) => {
          const person = entity.updatedBy!;
          const isNew = entity.createdAt === entity.updatedAt;
          return (
            <li key={key}>
              <Link to={href} className="flex min-h-12 items-center gap-3 rounded-2xl px-2 py-1.5 transition hover:bg-surface-2">
                <span
                  className={cn(
                    'grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white',
                    person === 'dennis' ? 'bg-violet' : 'bg-rose',
                  )}
                  aria-hidden
                >
                  {COUPLE[person].name[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{label}</span>
                  <span className="block truncate text-xs text-muted">
                    {COUPLE[person].nickname} hat {isNew ? 'neu angelegt' : 'bearbeitet'} · {STORE_LABELS[store]}
                  </span>
                </span>
                <time dateTime={entity.updatedAt} className="shrink-0 text-xs font-bold text-muted">
                  {relativeTime(entity.updatedAt)}
                </time>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
