import { useMemo } from 'react';
import { Link } from 'react-router';
import { Heart } from 'lucide-react';
import { COUPLE } from '@/data/seed/initialData';
import { burstFromElement } from '@/components/animations/burst';
import { useStore } from '@/hooks/useStore';
import { PATHS, withDetail } from '@/app/paths';
import { SmartImage } from '@/components/ui/SmartImage';
import { daysBetween, formatDate, todayIso } from '@/lib/date';

/** The one number the home page leads with. */
function dayCount(today: string): { value: string; label: string } {
  const days = daysBetween(COUPLE.specialDate, today);
  if (days >= 0) return { value: String(days + 1), label: `Tage seit dem ${formatDate(COUPLE.specialDate)}` };
  return { value: String(-days), label: `Tage bis zum ${formatDate(COUPLE.specialDate)}` };
}

export function Hero() {
  const { value, label } = dayCount(todayIso());
  const memories = useStore('memories').items;
  // The newest memory with a photo becomes the picture of the page.
  const cover = useMemo(
    () => [...memories].filter((m) => m.imageUrl).sort((a, b) => (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt))[0],
    [memories],
  );

  return (
    <section aria-labelledby="hero-title" className="flex flex-col gap-8">
      <div className="grid items-end gap-6 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <p className="text-[15px] text-muted">
            {COUPLE.dennis.nickname} & {COUPLE.nadine.nickname}
            <span className="ml-2 text-[13px] tracking-[0.08em] text-rose" lang="ja">
              ふたりの世界
            </span>
          </p>
          <h1 id="hero-title" className="mt-2 text-[clamp(2.5rem,7vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.035em]">
            Dennis{' '}
            <button
              type="button"
              aria-label="Herz – klick mich"
              onClick={(e) => burstFromElement(e.currentTarget, ['💗', '✨'], 14)}
              className="inline-grid size-[0.8em] place-items-center align-[-0.04em] text-rose transition hover:scale-110 active:scale-90"
            >
              <Heart className="size-[0.62em] fill-current" aria-hidden />
            </button>{' '}
            Nadine
          </h1>
        </div>
        <div className="sm:text-right">
          <p className="text-[clamp(2.75rem,6vw,4rem)] font-semibold leading-none tracking-[-0.04em] text-rose">{value}</p>
          <p className="mt-2 text-sm text-muted">{label}</p>
        </div>
      </div>

      {cover && (
        <Link to={withDetail(PATHS.memories, cover.id)} className="group relative block overflow-hidden rounded-2xl">
          <SmartImage src={cover.imageUrl} alt={cover.title} aspect="aspect-[16/9] sm:aspect-[21/8]" className="transition duration-700 group-hover:scale-[1.015]" eager />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-5 pt-16 text-white">
            <span className="block text-xs text-white/75">Zuletzt erlebt{cover.date ? ` · ${formatDate(cover.date)}` : ''}</span>
            <span className="block text-lg font-semibold">{cover.title}</span>
          </span>
        </Link>
      )}
    </section>
  );
}
