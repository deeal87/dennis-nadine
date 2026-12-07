import { COUPLE } from '@/data/seed/initialData';
import type { Person } from '@/types/models';

const PEOPLE: Person[] = ['dennis', 'nadine'];
const COLOR: Record<Person, string> = { dennis: 'var(--chart-dennis)', nadine: 'var(--chart-nadine)' };
/** Below this share the block is too narrow for its label. */
const LABEL_MIN_SHARE = 0.14;

/** Tall segmented bar: who of you two added or changed how much. */
export function SplitBar({ counts }: { counts: Record<Person, number> }) {
  const total = counts.dennis + counts.nadine;
  if (total === 0) return <p className="text-sm text-muted">Noch keine Einträge mit Namen – ab jetzt merkt sich jede Änderung, von wem sie ist.</p>;
  const share = (p: Person) => counts[p] / total;
  const percent = (p: Person) => `${Math.round(share(p) * 100)} %`;
  return (
    <figure className="flex flex-col gap-3">
      <div
        className="flex h-7 gap-0.5"
        role="img"
        aria-label={PEOPLE.map((p) => `${COUPLE[p].name}: ${counts[p]} Einträge (${percent(p)})`).join(', ')}
      >
        {PEOPLE.filter((p) => counts[p] > 0).map((p) => (
          <span
            key={p}
            title={`${COUPLE[p].name}: ${counts[p]} Einträge`}
            className="flex items-center rounded-[4px] px-2 text-xs font-semibold text-white transition-[flex-grow] duration-500"
            style={{ flexGrow: counts[p], flexBasis: 0, background: COLOR[p] }}
          >
            {share(p) >= LABEL_MIN_SHARE && percent(p)}
          </span>
        ))}
      </div>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {PEOPLE.map((p) => (
          <span key={p} className="inline-flex items-center gap-2">
            <span className="size-3 rounded-[3px]" style={{ background: COLOR[p] }} aria-hidden />
            <span className="font-medium">{COUPLE[p].name}</span>
            <span className="text-muted">{counts[p]} Einträge</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
