import { describe, expect, it } from 'vitest';
import type { DatePlace } from '@/types/models';
import { eventsInMonth, monthGrid, shiftMonth } from './events';
import { toIcs } from './ics';

const base = { createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' };

describe('calendar', () => {
  it('builds Monday-first month grids', () => {
    const grid = monthGrid('2026-12'); // 1 Dec 2026 is a Tuesday
    expect(grid[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('collects dated entries and yearly anniversaries', () => {
    const plan: DatePlace = { ...base, id: 'd', name: 'Ramen', category: 'restaurant', status: 'todo', tags: [], date: '2027-09-03', city: 'Köln' };
    const events = eventsInMonth({ timeline: [], dates: [plan], bucket: [], memories: [] }, '2027-09');
    expect(events.map((e) => `${e.kind}:${e.date}`)).toEqual(['plan:2027-09-03', 'anniversary:2027-09-09']);
    expect(eventsInMonth({ timeline: [], dates: [], bucket: [], memories: [] }, '2026-09')).toEqual([]);
  });

  it('exports all-day events as ics', () => {
    const ics = toIcs({ id: 'a', kind: 'anniversary', date: '2027-09-09', title: 'Jahrestag; wir', href: '/', yearly: true }, 'https://x.test/', new Date('2026-12-07T10:00:00Z'));
    expect(ics).toContain('DTSTART;VALUE=DATE:20270909');
    expect(ics).toContain('DTEND;VALUE=DATE:20270910');
    expect(ics).toContain('SUMMARY:Jahrestag\\; wir');
    expect(ics).toContain('RRULE:FREQ=YEARLY');
    expect(ics.split('\r\n')[0]).toBe('BEGIN:VCALENDAR');
  });
});
