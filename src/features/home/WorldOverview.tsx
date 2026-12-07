import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useRanking, useStore } from '@/hooks/useStore';
import { PATHS, withDetail } from '@/app/paths';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SmartImage } from '@/components/ui/SmartImage';
import { resolveRanking } from '@/lib/ranking';
import { formatDate, todayIso } from '@/lib/date';

function Panel({ title, to, linkLabel, children }: { title: string; to: string; linkLabel: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <Link to={to} className="-mr-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-[13px] text-muted transition hover:bg-surface-2 hover:text-ink">
          {linkLabel} <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      {children}
    </section>
  );
}

export function WorldOverview() {
  const anime = useStore('anime').items;
  const bucket = useStore('bucket').items;
  const timeline = useStore('timeline').items;
  const top3 = useRanking('anime-top3');
  const ranked = useMemo(() => resolveRanking(top3.itemIds, anime).slice(0, 3), [top3.itemIds, anime]);
  const done = bucket.filter((b) => b.done).length;

  const today = todayIso();
  const moments = useMemo(() => [...timeline].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3), [timeline]);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Panel title="Unsere Top 3" to={PATHS.anime} linkLabel="Anime">
        {ranked.length === 0 ? (
          <p className="text-sm text-muted">Noch keine Top 3 gewählt.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {ranked.map((a, index) => (
              <li key={a.id}>
                <Link to={withDetail(PATHS.anime, a.id)} className="flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-surface-2">
                  <span className="w-4 shrink-0 text-center text-sm font-semibold text-muted tabular-nums" aria-label={`Platz ${index + 1}`}>
                    {index + 1}
                  </span>
                  <SmartImage src={a.coverUrl} alt={a.title} aspect="aspect-[3/4]" fallbackEmoji="🎬" className="w-9 shrink-0 rounded-md" />
                  <span className="min-w-0 truncate font-medium">{a.title}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <Panel title="Bucket List" to={PATHS.bucket} linkLabel="Alle Träume">
        {bucket.length === 0 ? (
          <p className="text-sm text-muted">Noch keine Träume notiert.</p>
        ) : (
          <>
            <ProgressBar value={done} max={bucket.length} label="erledigt" />
            <ul className="flex flex-col gap-1 text-sm">
              {bucket
                .filter((b) => !b.done)
                .slice(0, 3)
                .map((b) => (
                  <li key={b.id} className="flex items-center gap-2.5 border-t border-line py-2 first:border-t-0">
                    <span className="size-3.5 shrink-0 rounded-full border border-ink/30" aria-hidden />
                    <span className="truncate">{b.title}</span>
                  </li>
                ))}
            </ul>
          </>
        )}
      </Panel>

      <Panel title="Timeline" to={PATHS.timeline} linkLabel="Timeline">
        <ol className="flex flex-col gap-2">
          {moments.map((m) => (
            <li key={m.id}>
              <Link to={withDetail(PATHS.timeline, m.id)} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-surface-2">
                <span className="w-12 shrink-0 text-xs font-medium tabular-nums text-muted">{formatDate(m.date).slice(0, 6)}</span>
                <span className="min-w-0">
                  <span className="block truncate font-medium">{m.title}</span>
                  {m.date > today && <span className="block text-xs text-rose">bald</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
