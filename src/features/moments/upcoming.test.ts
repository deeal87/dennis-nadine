import { describe, expect, it } from 'vitest';
import type { DatePlace, Memory, TimelineEvent } from '@/types/models';
import { nextYearly, onThisDay, upcoming, type MomentsData } from './upcoming';

const base = { createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' };
const data = (patch: Partial<MomentsData>): MomentsData => ({ timeline: [], dates: [], bucket: [], memories: [], ...patch });

describe('upcoming', () => {
  it('finds the next yearly date and handles leap days', () => {
    expect(nextYearly('2026-09-09', '2027-03-01')).toEqual({ date: '2027-09-09', years: 1 });
    expect(nextYearly('2026-09-09', '2027-09-10')).toEqual({ date: '2028-09-09', years: 2 });
    expect(nextYearly('2028-02-29', '2029-01-01')).toEqual({ date: '2029-02-28', years: 1 });
  });

  it('lists anniversaries, milestones and planned dates in order', () => {
    const plan: DatePlace = { ...base, id: 'd', name: 'Ramen-Bar', category: 'restaurant', status: 'todo', tags: [], date: '2026-12-20' };
    const list = upcoming(data({ dates: [plan] }), '2026-12-07');
    expect(list.map((i) => `${i.kind}:${i.date}`)).toEqual([
      'milestone:2026-12-17', // day 100 since 2026-09-09
      'date:2026-12-20',
      'milestone:2027-03-27',
      'milestone:2027-07-05',
      'anniversary:2027-09-09',
    ]);
    expect(list.find((i) => i.kind === 'anniversary')).toMatchObject({ title: 'Unser Jahrestag', detail: '1. Jahrestag' });
  });

  it('shows what happened on this day in earlier years', () => {
    const memory: Memory = { ...base, id: 'm', title: 'Erster Ausflug', category: 'date', date: '2025-12-07' };
    const event: TimelineEvent = { ...base, id: 't', title: 'Heute', category: 'besonders', date: '2026-12-07' };
    expect(onThisDay(data({ memories: [memory], timeline: [event] }), '2026-12-07')).toEqual([
      expect.objectContaining({ id: 'm', years: 1, title: 'Erster Ausflug' }),
    ]);
  });
});
