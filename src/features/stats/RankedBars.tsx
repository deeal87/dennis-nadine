/** Ranked horizontal bars, one hue, value at the tip. Every value is labelled, so no hover layer is needed. */
export function RankedBars({ items, label }: { items: ReadonlyArray<{ label: string; value: number }>; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ol className="flex flex-col gap-2.5" aria-label={label}>
      {items.map((item) => (
        <li key={item.label} className="grid grid-cols-[minmax(5.5rem,8rem)_1fr] items-center gap-3 text-sm">
          <span className="truncate font-medium">{item.label}</span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 rounded-r-[4px]" style={{ width: `${(item.value / max) * 85}%`, background: 'var(--chart-1)' }} aria-hidden />
            <span className="text-xs font-semibold tabular-nums">{item.value}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
