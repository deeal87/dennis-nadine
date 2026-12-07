/**
 * Pure calculations behind "Unser Jahr". Everything works on plain arrays so
 * it can be tested without a database.
 */
import { normalizeGenres } from '../anime/genres';
import type { Anime, BaseEntity, BucketItem, DatePlace, Funko, LegoSet, Memory, Person, Recipe, TimelineEvent } from '@/types/models';

export type MomentKind = 'anime' | 'date' | 'memory' | 'bucket' | 'timeline';

export const MOMENT_LABELS: Record<MomentKind, string> = {
  anime: 'Anime geschaut',
  date: 'Dates erlebt',
  memory: 'Memories',
  bucket: 'Träume erfüllt',
  timeline: 'Timeline-Momente',
};

export interface Moment {
  kind: MomentKind;
  /** YYYY-MM-DD */
  date: string;
}

export interface WorldData {
  anime: readonly Anime[];
  dates: readonly DatePlace[];
  memories: readonly Memory[];
  bucket: readonly BucketItem[];
  timeline: readonly TimelineEvent[];
  recipes: readonly Recipe[];
  funkos: readonly Funko[];
  lego: readonly LegoSet[];
}

/** A year ("2026") or every year. */
export type Period = 'all' | `${number}`;

const day = (iso: string) => iso.slice(0, 10);
export const inPeriod = (date: string | undefined, period: Period): date is string => !!date && (period === 'all' || date.startsWith(period));

/** Everything you experienced together, each on the day it happened. */
export function collectMoments(data: WorldData): Moment[] {
  return [
    ...data.anime.filter((a) => a.status === 'completed' && a.watchedAt).map((a) => ({ kind: 'anime' as const, date: a.watchedAt! })),
    ...data.dates.filter((d) => d.status === 'done' && d.date).map((d) => ({ kind: 'date' as const, date: d.date! })),
    ...data.memories.map((m) => ({ kind: 'memory' as const, date: m.date ?? day(m.createdAt) })),
    ...data.bucket.filter((b) => b.done).map((b) => ({ kind: 'bucket' as const, date: b.date ?? day(b.updatedAt) })),
    ...data.timeline.map((t) => ({ kind: 'timeline' as const, date: t.date })),
  ];
}

/** Years that have moments, newest first – always including the current one. */
export function availableYears(moments: readonly Moment[], now = new Date()): string[] {
  const years = new Set(moments.map((m) => m.date.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)));
  years.add(String(now.getFullYear()));
  return [...years].sort().reverse();
}

export interface ChartBucket {
  key: string;
  label: string;
  short: string;
  total: number;
  parts: Array<{ label: string; value: number }>;
}

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

function toBucket(key: string, label: string, short: string, moments: readonly Moment[]): ChartBucket {
  const counts = new Map<MomentKind, number>();
  for (const m of moments) counts.set(m.kind, (counts.get(m.kind) ?? 0) + 1);
  return {
    key,
    label,
    short,
    total: moments.length,
    parts: [...counts].sort((a, b) => b[1] - a[1]).map(([kind, value]) => ({ label: MOMENT_LABELS[kind], value })),
  };
}

/** Twelve months for one year, or one column per year for "all". */
export function momentsOverTime(moments: readonly Moment[], period: Period): ChartBucket[] {
  if (period === 'all') {
    const years = [...new Set(moments.map((m) => m.date.slice(0, 4)))].sort();
    return years.map((y) => toBucket(y, y, y, moments.filter((m) => m.date.startsWith(y))));
  }
  return MONTHS.map((name, index) => {
    const prefix = `${period}-${String(index + 1).padStart(2, '0')}`;
    return toBucket(prefix, `${name} ${period}`, name.slice(0, 3), moments.filter((m) => m.date.startsWith(prefix)));
  });
}

export interface Highlights {
  total: number;
  byKind: Record<MomentKind, number>;
  newRecipes: number;
  newCollectibles: number;
}

export function highlights(data: WorldData, moments: readonly Moment[], period: Period): Highlights {
  const inside = moments.filter((m) => inPeriod(m.date, period));
  const byKind = { anime: 0, date: 0, memory: 0, bucket: 0, timeline: 0 } satisfies Record<MomentKind, number>;
  for (const m of inside) byKind[m.kind]++;
  const created = (items: readonly BaseEntity[]) => items.filter((i) => inPeriod(day(i.createdAt), period)).length;
  return {
    total: inside.length,
    byKind,
    newRecipes: created(data.recipes),
    newCollectibles: created([...data.funkos, ...data.lego].filter((c) => c.status === 'owned')),
  };
}

/** How many entries each of you added or changed last. */
export function contributions(data: WorldData, period: Period): Record<Person, number> {
  const result: Record<Person, number> = { dennis: 0, nadine: 0 };
  const all: readonly BaseEntity[] = [...data.anime, ...data.dates, ...data.memories, ...data.bucket, ...data.timeline, ...data.recipes, ...data.funkos, ...data.lego];
  for (const item of all) if (item.updatedBy && inPeriod(day(item.updatedAt), period)) result[item.updatedBy]++;
  return result;
}

/** Most frequent genres of the anime you watched or added in the period. */
export function topGenres(anime: readonly Anime[], period: Period, limit = 6): Array<{ label: string; value: number }> {
  const counts = new Map<string, number>();
  for (const a of anime) {
    if (!inPeriod(a.watchedAt, period) && !inPeriod(day(a.createdAt), period)) continue;
    for (const genre of normalizeGenres(a.genres)) counts.set(genre, (counts.get(genre) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'de'))
    .slice(0, limit)
    .map(([label, value]) => ({ label, value }));
}

export interface RatingMatch {
  pairs: number;
  dennis: number;
  nadine: number;
  /** 100 = always the same stars. */
  agreement: number;
}

/** Compares your star ratings on anime and dates both of you rated. */
export function ratingMatch(data: WorldData, period: Period): RatingMatch | null {
  const rated = [...data.anime, ...data.dates].filter(
    (r) => (r.dennisRating ?? 0) > 0 && (r.nadineRating ?? 0) > 0 && inPeriod(day(r.updatedAt), period),
  );
  if (rated.length === 0) return null;
  const avg = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const diff = avg(rated.map((r) => Math.abs(r.dennisRating! - r.nadineRating!)));
  return {
    pairs: rated.length,
    dennis: avg(rated.map((r) => r.dennisRating!)),
    nadine: avg(rated.map((r) => r.nadineRating!)),
    agreement: Math.round((1 - diff / 4) * 100),
  };
}

/** A clean axis maximum (1, 2, 5, 10, 20, 50 …) at or above `max`. */
export function niceMax(max: number): number {
  if (max <= 4) return Math.max(1, Math.ceil(max));
  const magnitude = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * magnitude >= max) return step * magnitude;
  return 10 * magnitude;
}
