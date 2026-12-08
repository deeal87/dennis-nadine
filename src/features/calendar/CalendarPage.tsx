import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CalendarPlus, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { downloadFile } from '@/lib/download';
import { formatDate, todayIso } from '@/lib/date';
import { useMomentsData } from '../moments/useMomentsData';
import { EVENT_META, eventsInMonth, monthGrid, shiftMonth, type CalendarEvent } from './events';
import { toIcs } from './ics';
import { AddToCalendar } from './AddToCalendar';

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const monthName = (month: string) => new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' }).format(new Date(`${month}-15T12:00:00`));
const weekday = (date: string) => new Intl.DateTimeFormat('de-DE', { weekday: 'long' }).format(new Date(`${date}T12:00:00`));

function exportEvent(event: CalendarEvent) {
  const url = new URL(`${import.meta.env.BASE_URL}${event.href.replace(/^\//, '')}`, location.origin).href;
  downloadFile(`${event.title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}.ics`, toIcs(event, url), 'text/calendar');
}

export default function CalendarPage() {
  useDocumentTitle('Kalender');
  const today = todayIso();
  const data = useMomentsData();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const events = useMemo(() => eventsInMonth(data, month), [data, month]);
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [events]);
  const weeks = monthGrid(month);
  const agenda = selected ? (byDay.get(selected) ?? []) : events;

  const go = (delta: number) => {
    setMonth((m) => shiftMonth(m, delta));
    setSelected(null);
  };

  return (
    <>
      <PageHeader
        emoji="📅"
        kicker="カレンダー"
        title="Unser Kalender"
        subtitle="Dates, Jahrestage, Pläne und Erinnerungen auf einen Blick."
        actions={
          <Button icon={Plus} onClick={() => setAdding(selected ?? today)}>
            Termin
          </Button>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-label={monthName(month)} className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">{monthName(month)}</h2>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => (setMonth(today.slice(0, 7)), setSelected(today))}>
                Heute
              </Button>
              <IconButton icon={ChevronLeft} label="Vorheriger Monat" onClick={() => go(-1)} className="size-9" />
              <IconButton icon={ChevronRight} label="Nächster Monat" onClick={() => go(1)} className="size-9" />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line">
            <div className="grid grid-cols-7 border-b border-line bg-surface-2 text-center text-xs font-medium text-muted">
              {WEEKDAYS.map((d) => (
                <span key={d} className="py-2">
                  {d}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-px bg-line">
              {weeks.flat().map((day, i) => {
                if (!day) return <span key={`empty-${i}`} className="min-h-14 bg-surface-2/50 sm:min-h-24" />;
                const dayEvents = byDay.get(day) ?? [];
                const isToday = day === today;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelected(selected === day ? null : day)}
                    aria-pressed={selected === day}
                    aria-label={`${formatDate(day, true)}${dayEvents.length ? `, ${dayEvents.length} Einträge` : ''}`}
                    className={cn(
                      'flex min-h-14 flex-col items-start gap-1 bg-surface p-1.5 text-left transition hover:bg-surface-2 sm:min-h-24 sm:p-2',
                      selected === day && '!bg-surface-2 ring-2 ring-inset ring-ink/70',
                    )}
                  >
                    <span className={cn('grid size-6 place-items-center rounded-full text-xs font-medium tabular-nums', isToday ? 'bg-accent text-on-accent' : 'text-muted')}>
                      {+day.slice(8)}
                    </span>
                    {/* Phone: dots. Larger screens: short titles. */}
                    <span className="flex flex-wrap gap-1 sm:hidden">
                      {dayEvents.slice(0, 4).map((e) => (
                        <span key={e.id} className={cn('size-1.5 rounded-full', EVENT_META[e.kind].dot)} />
                      ))}
                    </span>
                    <span className="hidden w-full flex-col gap-0.5 sm:flex">
                      {dayEvents.slice(0, 2).map((e) => (
                        <span key={e.id} className="flex items-center gap-1.5 truncate text-[11px] leading-tight">
                          <span className={cn('size-1.5 shrink-0 rounded-full', EVENT_META[e.kind].dot)} />
                          <span className="truncate">{e.title}</span>
                        </span>
                      ))}
                      {dayEvents.length > 2 && <span className="text-[11px] text-muted">+{dayEvents.length - 2}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legende">
            {Object.values(EVENT_META).map((meta) => (
              <li key={meta.label} className="inline-flex items-center gap-1.5">
                <span className={cn('size-2 rounded-full', meta.dot)} aria-hidden />
                {meta.label}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="agenda-title" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="agenda-title" className="text-xl font-semibold">
              {selected ? `${weekday(selected)}, ${formatDate(selected, true)}` : `Alles im ${monthName(month).split(' ')[0]}`}
            </h2>
            {selected && (
              <Button size="sm" variant="soft" icon={Plus} onClick={() => setAdding(selected)}>
                Eintragen
              </Button>
            )}
          </div>
          {agenda.length === 0 ? (
            <button
              type="button"
              onClick={() => setAdding(selected ?? (month === today.slice(0, 7) ? today : `${month}-01`))}
              className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted transition hover:border-ink/30 hover:text-ink"
            >
              {selected ? 'An diesem Tag ist nichts eingetragen.' : 'In diesem Monat ist noch nichts eingetragen.'}
              <span className="mt-1 block font-medium text-ink">+ Etwas eintragen</span>
            </button>
          ) : (
            <ul className="flex flex-col rounded-2xl border border-line px-4 py-1">
              {agenda.map((event) => (
                <li key={event.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
                  <span className="w-10 shrink-0 text-center">
                    <span className="block text-lg font-semibold leading-none tabular-nums">{+event.date.slice(8)}</span>
                    <span className="block text-[11px] text-muted">{weekday(event.date).slice(0, 2)}</span>
                  </span>
                  <Link to={event.href} className="min-w-0 flex-1 transition hover:opacity-75">
                    <span className="block truncate text-[15px] font-medium">{event.title}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <span className={cn('size-1.5 rounded-full', EVENT_META[event.kind].dot)} aria-hidden />
                      {EVENT_META[event.kind].label}
                      {event.location && ` · ${event.location}`}
                    </span>
                  </Link>
                  {event.date >= today && (
                    <IconButton icon={CalendarPlus} label={`„${event.title}“ in den Handy-Kalender`} onClick={() => exportEvent(event)} className="size-9" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      {adding && <AddToCalendar day={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
