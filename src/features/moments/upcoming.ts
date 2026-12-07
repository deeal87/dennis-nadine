/**
 * What's coming up (anniversaries, day milestones, planned dates and dreams)
 * and what happened on this day in earlier years. Pure functions over the data.
 */
import { COUPLE } from '@/data/seed/initialData';
import { PATHS, withDetail } from '@/app/paths';
import { addDays, daysBetween } from '@/lib/date';
import type { BucketItem, DatePlace, Memory, TimelineEvent } from '@/types/models';

export type UpcomingKind = 'anniversary' | 'milestone' | 'date' | 'bucket';

export interface Upcoming {
  id: string;
  kind: UpcomingKind;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  detail?: string;
  href: string;
}

export interface MomentsData {
  timeline: readonly TimelineEvent[];
  dates: readonly DatePlace[];
  bucket: readonly BucketItem[];
  memories: readonly Memory[];
}

const MILESTONES = [100, 200, 300, 500, 750, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000];

/** Next yearly recurrence of `date` on or after `today`, with the number of years. */
export function nextYearly(date: string, today: string): { date: string; years: number } {
  const year = +today.slice(0, 4);
  // 29 February falls back to 28 February in other years.
  const on = (y: number) => {
    const candidate = `${y}${date.slice(4)}`;
    return candidate.slice(5) === '02-29' && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1 ? `${y}-02-28` : candidate;
  };
  const thisYear = on(year);
  const next = thisYear >= today ? thisYear : on(year + 1);
  return { date: next, years: +next.slice(0, 4) - +date.slice(0, 4) };
}

export function upcoming(data: MomentsData, today: string, horizonDays = 400): Upcoming[] {
  const until = addDays(today, horizonDays);
  const items: Upcoming[] = [];

  // Our day, and every timeline moment, comes back every year.
  const yearly = [
    { id: 'our-day', date: COUPLE.specialDate, title: 'Unser Jahrestag', href: PATHS.timeline },
    ...data.timeline
      .filter((t) => t.date !== COUPLE.specialDate)
      .map((t) => ({ id: t.id, date: t.date, title: t.title, href: withDetail(PATHS.timeline, t.id) })),
  ];
  for (const entry of yearly) {
    const next = nextYearly(entry.date, today);
    if (next.years < 1 || next.date > until) continue;
    items.push({
      id: `anniversary:${entry.id}:${next.date}`,
      kind: 'anniversary',
      date: next.date,
      title: entry.title,
      detail: `${next.years}. Jahrestag`,
      href: entry.href,
    });
  }

  // Day milestones ("Tag 500") counted like the home page (day 1 = our day).
  for (const n of MILESTONES) {
    const date = addDays(COUPLE.specialDate, n - 1);
    if (date >= today && date <= until) items.push({ id: `milestone:${n}`, kind: 'milestone', date, title: `Tag ${n.toLocaleString('de-DE')}`, detail: 'Meilenstein', href: PATHS.home });
  }

  for (const d of data.dates) {
    if (d.status === 'todo' && d.date && d.date >= today && d.date <= until) {
      items.push({ id: `date:${d.id}`, kind: 'date', date: d.date, title: d.name, detail: d.city ?? 'Date', href: withDetail(PATHS.dates, d.id) });
    }
  }
  for (const b of data.bucket) {
    if (!b.done && b.date && b.date >= today && b.date <= until) {
      items.push({ id: `bucket:${b.id}`, kind: 'bucket', date: b.date, title: b.title, detail: 'Bucket List', href: withDetail(PATHS.bucket, b.id) });
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'de'));
}

export interface Flashback {
  id: string;
  years: number;
  title: string;
  image?: string;
  href: string;
}

/** Memories, moments and dates from this calendar day in earlier years. */
export function onThisDay(data: MomentsData, today: string): Flashback[] {
  const day = today.slice(5);
  const year = +today.slice(0, 4);
  const pick = (date: string | undefined) => !!date && date.slice(5) === day && +date.slice(0, 4) < year;
  return [
    ...data.memories.filter((m) => pick(m.date)).map((m) => ({ id: m.id, years: year - +m.date!.slice(0, 4), title: m.title, image: m.imageUrl, href: withDetail(PATHS.memories, m.id) })),
    ...data.timeline.filter((t) => pick(t.date)).map((t) => ({ id: t.id, years: year - +t.date.slice(0, 4), title: t.title, image: t.imageUrl, href: withDetail(PATHS.timeline, t.id) })),
    ...data.dates
      .filter((d) => d.status === 'done' && pick(d.date))
      .map((d) => ({ id: d.id, years: year - +d.date!.slice(0, 4), title: d.name, image: d.photoUrl, href: withDetail(PATHS.dates, d.id) })),
  ].sort((a, b) => a.years - b.years);
}

/** Days until an upcoming item. */
export const daysUntil = (item: Upcoming, today: string) => daysBetween(today, item.date);
