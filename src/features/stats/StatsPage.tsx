import { useMemo, useState, type ReactNode } from 'react';
import { useStore } from '@/hooks/useStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/ui/PageHeader';
import { FilterChips } from '@/components/ui/FilterChips';
import { COUPLE } from '@/data/seed/initialData';
import { ColumnChart } from './ColumnChart';
import { RankedBars } from './RankedBars';
import { SplitBar } from './SplitBar';
import {
  availableYears,
  collectMoments,
  contributions,
  highlights,
  momentsOverTime,
  ratingMatch,
  topGenres,
  type Period,
  type WorldData,
} from './insights';

function useWorld(): WorldData {
  const anime = useStore('anime').items;
  const dates = useStore('dates').items;
  const memories = useStore('memories').items;
  const bucket = useStore('bucket').items;
  const timeline = useStore('timeline').items;
  const recipes = useStore('recipes').items;
  const funkos = useStore('funkos').items;
  const lego = useStore('lego').items;
  return useMemo(
    () => ({ anime, dates, memories, bucket, timeline, recipes, funkos, lego }),
    [anime, dates, memories, bucket, timeline, recipes, funkos, lego],
  );
}

function Card({ title, subtitle, children, className }: { title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card flex flex-col gap-4 p-5 sm:p-6 ${className ?? ''}`}>
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Tile({ emoji, label, value }: { emoji: string; label: string; value: string | number }) {
  return (
    <li className="card flex flex-col gap-1 p-4">
      <span className="text-xl" aria-hidden>
        {emoji}
      </span>
      <span className="text-2xl font-extrabold leading-none">{value}</span>
      <span className="text-xs font-bold text-muted">{label}</span>
    </li>
  );
}

const stars = (value: number) => value.toLocaleString('de-DE', { maximumFractionDigits: 1 });

export default function StatsPage() {
  useDocumentTitle('Unser Jahr');
  const data = useWorld();
  const moments = useMemo(() => collectMoments(data), [data]);
  const years = useMemo(() => availableYears(moments), [moments]);
  const [period, setPeriod] = useState<Period>(() => years[0] as Period);

  const stats = useMemo(() => highlights(data, moments, period), [data, moments, period]);
  const buckets = useMemo(() => momentsOverTime(moments, period), [moments, period]);
  const who = useMemo(() => contributions(data, period), [data, period]);
  const genres = useMemo(() => topGenres(data.anime, period), [data.anime, period]);
  const ratings = useMemo(() => ratingMatch(data, period), [data, period]);
  const periodLabel = period === 'all' ? 'insgesamt' : `in ${period}`;

  const filters = [...years.map((y) => ({ id: y, label: y })), { id: 'all', label: 'Alle Jahre' }].map((f) => ({ ...f, matches: () => true }));

  return (
    <>
      <PageHeader emoji="📊" title="Unser Jahr" subtitle="Was ihr zusammen erlebt habt – in Zahlen." />

      <div className="mb-6">
        <FilterChips label="Zeitraum" filters={filters} value={period} onChange={(id) => setPeriod(id as Period)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card pattern-waves relative flex flex-col justify-center gap-1 overflow-hidden p-6 lg:row-span-2" aria-label="Gemeinsame Momente">
          <span className="text-sm font-bold text-muted">Gemeinsame Momente {periodLabel}</span>
          <span className="text-6xl font-extrabold leading-none">{stats.total}</span>
          <span className="text-sm text-muted">Anime, Dates, Memories, erfüllte Träume & Timeline</span>
        </section>

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-2" aria-label="Highlights">
          <Tile emoji="🎬" label="Anime geschaut" value={stats.byKind.anime} />
          <Tile emoji="❤️" label="Dates erlebt" value={stats.byKind.date} />
          <Tile emoji="📸" label="Memories" value={stats.byKind.memory} />
          <Tile emoji="🌠" label="Träume erfüllt" value={stats.byKind.bucket} />
          <Tile emoji="🍜" label="Neue Rezepte" value={stats.newRecipes} />
          <Tile emoji="🎁" label="Neu in der Sammlung" value={stats.newCollectibles} />
        </ul>

        <Card
          title={period === 'all' ? 'Momente pro Jahr' : 'Momente pro Monat'}
          subtitle="Antippen oder darüberfahren für Details"
          className="lg:col-span-3"
        >
          {stats.total === 0 ? (
            <p className="text-sm text-muted">Für diesen Zeitraum ist noch nichts eingetragen – mit Datum bei Dates, Anime („Gesehen am“) oder Memories füllt sich das hier.</p>
          ) : (
            <ColumnChart buckets={buckets} title={`Gemeinsame Momente ${periodLabel}`} unit="Momente" />
          )}
        </Card>

        <Card title="Wer trägt ein?" subtitle={`Zuletzt angelegt oder bearbeitet ${periodLabel}`}>
          <SplitBar counts={who} />
        </Card>

        <Card title="Lieblings-Genres" subtitle={`Anime, die ihr ${periodLabel} geschaut oder dazugenommen habt`}>
          {genres.length === 0 ? <p className="text-sm text-muted">Noch keine Genres eingetragen.</p> : <RankedBars items={genres} label="Genres nach Anzahl" />}
        </Card>

        <Card title="Seid ihr euch einig?" subtitle="Eure Sterne bei Anime & Dates im Vergleich">
          {ratings ? (
            <div className="flex flex-col gap-3">
              <p>
                <span className="text-4xl font-extrabold">{ratings.agreement} %</span>{' '}
                <span className="text-sm font-bold text-muted">Einigkeit bei {ratings.pairs} Bewertungen</span>
              </p>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {(['dennis', 'nadine'] as const).map((p) => (
                  <div key={p} className="rounded-2xl bg-surface-2 p-3">
                    <dt className="font-bold text-muted">Ø {COUPLE[p].name}</dt>
                    <dd className="text-xl font-extrabold">{stars(ratings[p])} ★</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <p className="text-sm text-muted">Sobald ihr beide dasselbe Anime oder Date bewertet habt, steht hier, wie einig ihr euch seid.</p>
          )}
        </Card>
      </div>
    </>
  );
}
