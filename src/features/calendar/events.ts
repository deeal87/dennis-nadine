/** Everything with a date, placed on the calendar. */
import { COUPLE } from '@/data/seed/initialData';
import { PATHS, withDetail } from '@/app/paths';
import type { MomentsData } from '../moments/upcoming';

export type EventKind = 'date' | 'plan' | 'timeline' | 'memory' | 'bucket' | 'anniversary';

export interface CalendarEvent {
  id: string;
  kind: EventKind;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  href: string;
  /** Repeats every year (anniversaries). */
  yearly?: boolean;
  location?: string;
}

export const EVENT_META: Record<EventKind, { label: string; dot: string }> = {
  plan: { label: 'Geplantes Date', dot: 'bg-accent' },
  date: { label: 'Date', dot: 'bg-[var(--chart-nadine)]' },
  anniversary: { label: 'Jahrestag', dot: 'bg-rose' },
  timeline: { label: 'Timeline', dot: 'bg-ink' },
  memory: { label: 'Erinnerung', dot: 'bg-[var(--chart-1)]' },
  bucket: { label: 'Bucket List', dot: 'bg-[var(--chart-dennis)]' },
};

/** Events of one month ("2026-12"), anniversaries included. */
export function eventsInMonth(data: MomentsData, month: string): CalendarEvent[] {
  const year = +month.slice(0, 4);
  const inMonth = (date?: string): date is string => !!date && date.startsWith(month);
  const events: CalendarEvent[] = [];

  for (const d of data.dates) {
    if (!inMonth(d.date)) continue;
    events.push({
      id: `date:${d.id}`,
      kind: d.status === 'todo' ? 'plan' : 'date',
      date: d.date,
      title: d.name,
      href: withDetail(PATHS.dates, d.id),
      location: [d.address, d.city].filter(Boolean).join(', ') || undefined,
    });
  }
  for (const t of data.timeline) {
    if (inMonth(t.date)) events.push({ id: `timeline:${t.id}`, kind: 'timeline', date: t.date, title: t.title, href: withDetail(PATHS.timeline, t.id) });
  }
  for (const m of data.memories) {
    if (inMonth(m.date)) events.push({ id: `memory:${m.id}`, kind: 'memory', date: m.date, title: m.title, href: withDetail(PATHS.memories, m.id) });
  }
  for (const b of data.bucket) {
    if (inMonth(b.date)) events.push({ id: `bucket:${b.id}`, kind: 'bucket', date: b.date, title: b.title, href: withDetail(PATHS.bucket, b.id) });
  }

  // Yearly: our day and every timeline moment, from the first anniversary on.
  const yearly = [{ id: 'our-day', date: COUPLE.specialDate, title: 'Unser Jahrestag', href: PATHS.timeline }, ...data.timeline.filter((t) => t.date !== COUPLE.specialDate)];
  for (const y of yearly) {
    const years = year - +y.date.slice(0, 4);
    if (years < 1 || y.date.slice(5, 7) !== month.slice(5, 7)) continue;
    events.push({
      id: `anniversary:${y.id}:${year}`,
      kind: 'anniversary',
      date: `${year}${y.date.slice(4)}`,
      title: `${y.title} (${years}. Jahrestag)`,
      href: 'href' in y ? y.href : withDetail(PATHS.timeline, y.id),
      yearly: true,
    });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'de'));
}

/** Weeks (Monday first) covering the month; days outside the month are null. */
export function monthGrid(month: string): Array<Array<string | null>> {
  const [y, m] = [+month.slice(0, 4), +month.slice(5, 7)];
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7;
  const cells: Array<string | null> = [...Array<null>(offset).fill(null)];
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, '0')}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

export function shiftMonth(month: string, delta: number): string {
  const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}
