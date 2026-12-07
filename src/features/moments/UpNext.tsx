import { useMemo } from 'react';
import { Link } from 'react-router';
import { CalendarHeart, Flag, Heart, MapPin, type LucideIcon } from 'lucide-react';
import { PATHS } from '@/app/paths';
import { SmartImage } from '@/components/ui/SmartImage';
import { daysBetween, formatDate, todayIso, untilLabel } from '@/lib/date';
import { onThisDay, upcoming, type UpcomingKind } from './upcoming';
import { useMomentsData } from './useMomentsData';

const ICONS: Record<UpcomingKind, LucideIcon> = { anniversary: Heart, milestone: Flag, date: MapPin, bucket: CalendarHeart };

/** Home: countdown to the next special day, the few after it, and "heute vor x Jahren". */
export function UpNext() {
  const data = useMomentsData();
  const today = todayIso();
  const list = useMemo(() => upcoming(data, today).slice(0, 5), [data, today]);
  const flashbacks = useMemo(() => onThisDay(data, today), [data, today]);
  const [first, ...rest] = list;
  if (!first && flashbacks.length === 0) return null;
  const flashback = flashbacks[0];

  return (
    <section aria-labelledby="upnext-title" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="upnext-title" className="text-xl font-semibold">
          Als Nächstes
        </h2>
        <Link to={PATHS.calendar} className="text-[13px] text-muted transition hover:text-ink">
          Kalender öffnen
        </Link>
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {first && (
          <Link to={first.href} className="group flex flex-col justify-between gap-6 rounded-2xl bg-ink p-5 text-bg transition hover:opacity-95 sm:p-6">
            <p className="text-[13px] text-bg/60">
              {formatDate(first.date, true)} · {first.detail}
            </p>
            <div>
              <p className="text-[clamp(2.75rem,6vw,4rem)] font-semibold leading-none tracking-[-0.04em]">
                {daysBetween(today, first.date) === 0 ? 'Heute' : daysBetween(today, first.date)}
                {daysBetween(today, first.date) > 0 && <span className="ml-2 text-lg font-medium tracking-normal text-bg/60">{daysBetween(today, first.date) === 1 ? 'Tag' : 'Tage'}</span>}
              </p>
              <p className="mt-2 text-lg font-semibold">{first.title}</p>
            </div>
          </Link>
        )}
        <div className="flex flex-col gap-3">
          {rest.length > 0 && (
            <ul className="flex flex-col rounded-2xl border border-line px-4 py-1">
              {rest.map((item) => {
                const Icon = ICONS[item.kind];
                return (
                  <li key={item.id} className="border-t border-line first:border-t-0">
                    <Link to={item.href} className="flex min-h-12 items-center gap-3 py-2 transition hover:opacity-75">
                      <Icon className="size-4 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{item.title}</span>
                        <span className="block text-xs text-muted">
                          {formatDate(item.date)} · {item.detail}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-medium text-rose">{untilLabel(daysBetween(today, item.date))}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {flashback && (
            <Link to={flashback.href} className="group flex items-center gap-4 rounded-2xl border border-line p-3 transition hover:border-ink/25">
              <SmartImage src={flashback.image} alt={flashback.title} aspect="aspect-square" className="w-16 shrink-0 rounded-xl" />
              <span className="min-w-0">
                <span className="block text-xs text-rose">
                  Heute vor {flashback.years} {flashback.years === 1 ? 'Jahr' : 'Jahren'}
                </span>
                <span className="block truncate text-[15px] font-semibold">{flashback.title}</span>
                {flashbacks.length > 1 && <span className="block text-xs text-muted">und {flashbacks.length - 1} weitere Erinnerungen</span>}
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
