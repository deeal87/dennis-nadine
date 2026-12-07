import { useId, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { niceMax, type ChartBucket } from './insights';

const PLOT_HEIGHT = 168;

/** Beside the hovered column (never on top of it), on the side with more room. */
function tooltipPosition(index: number, count: number): CSSProperties {
  const left = index < count / 2;
  const edge = ((left ? index + 1 : count - index) / count) * 100;
  return left ? { left: `calc(${edge}% + 0.25rem)` } : { right: `calc(${edge}% + 0.25rem)` };
}

interface ColumnChartProps {
  buckets: readonly ChartBucket[];
  /** Accessible name and table caption. */
  title: string;
  unit: string;
}

/**
 * Single-series column chart: one hue, hairline grid, 4px rounded caps.
 * Each column is a focusable hit target with a tooltip; a table view twins it.
 */
export function ColumnChart({ buckets, title, unit }: ColumnChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const tooltipId = useId();
  const max = niceMax(Math.max(0, ...buckets.map((b) => b.total)));
  const ticks = [max, max / 2, 0].filter((t, i, all) => Number.isInteger(t) && all.indexOf(t) === i);
  const peak = buckets.reduce((best, b, i) => (b.total > (buckets[best]?.total ?? 0) ? i : best), 0);
  const current = active === null ? null : buckets[active];

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex gap-2">
        {/* Y axis */}
        <div className="relative w-6 shrink-0 text-right text-[11px] font-medium tabular-nums text-muted" style={{ height: PLOT_HEIGHT }} aria-hidden>
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - tick / max) * 100}%` }}>
              {tick}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative" style={{ height: PLOT_HEIGHT }} onPointerLeave={() => setActive(null)}>
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute inset-x-0 h-px"
                style={{ top: `${(1 - tick / max) * 100}%`, background: tick === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)' }}
                aria-hidden
              />
            ))}
            <ol className="absolute inset-0 flex" aria-label={title}>
              {buckets.map((bucket, index) => {
                const height = (bucket.total / max) * 100;
                return (
                  <li key={bucket.key} className="relative flex flex-1 justify-center">
                    <button
                      type="button"
                      className="group flex h-full w-full items-end justify-center rounded-lg outline-none focus-visible:bg-surface-2"
                      onPointerEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      onBlur={() => setActive(null)}
                      aria-describedby={active === index ? tooltipId : undefined}
                      aria-label={`${bucket.label}: ${bucket.total} ${unit}`}
                    >
                      {bucket.total > 0 && (
                        <span
                          className={cn('relative w-[min(24px,60%)] rounded-t-[4px] transition-[filter,height] duration-500', active === index && 'brightness-110')}
                          style={{ height: `${height}%`, background: 'var(--chart-1)' }}
                        >
                          {index === peak && active === null && (
                            <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-xs font-semibold text-ink">{bucket.total}</span>
                          )}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>

            {current && active !== null && (
              <div
                id={tooltipId}
                role="tooltip"
                className="pointer-events-none absolute top-0 z-10 w-max max-w-48 rounded-xl border border-line bg-surface px-3 py-2 text-left shadow-[var(--shadow-lift)]"
                style={tooltipPosition(active, buckets.length)}
              >
                <p className="text-lg font-semibold leading-tight">
                  {current.total} <span className="text-xs font-medium text-muted">{unit}</span>
                </p>
                <p className="text-xs font-medium text-muted">{current.label}</p>
                {current.parts.length > 0 && (
                  <ul className="mt-1.5 flex flex-col gap-0.5 border-t border-line pt-1.5 text-xs">
                    {current.parts.map((part) => (
                      <li key={part.label} className="flex justify-between gap-3">
                        <span className="text-muted">{part.label}</span>
                        <strong className="tabular-nums">{part.value}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* X axis */}
          <div className="mt-1.5 flex text-[11px] font-medium text-muted" aria-hidden>
            {buckets.map((bucket) => (
              <span key={bucket.key} className="flex-1 truncate text-center">
                {bucket.short}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-muted hover:text-ink">Als Tabelle anzeigen</summary>
        <table className="mt-2 w-full text-left">
          <caption className="sr-only">{title}</caption>
          <thead>
            <tr className="text-xs text-muted">
              <th className="py-1 font-medium">Zeitraum</th>
              <th className="py-1 text-right font-medium">{unit}</th>
              <th className="py-1 pl-4 font-medium">Davon</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((bucket) => (
              <tr key={bucket.key} className="border-t border-line">
                <td className="py-1.5">{bucket.label}</td>
                <td className="py-1.5 text-right font-medium tabular-nums">{bucket.total}</td>
                <td className="py-1.5 pl-4 text-muted">{bucket.parts.map((p) => `${p.value} ${p.label}`).join(' · ') || '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
