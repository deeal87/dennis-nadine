import { useEffect, useMemo } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { TimelineEvent } from '@/types/models';
import { timelineRepository } from '@/data/repositories';
import { COUPLE } from '@/data/seed/initialData';
import { useStore } from '@/hooks/useStore';
import { useEditor } from '@/hooks/useEditor';
import { useEntityActions } from '@/hooks/useEntityActions';
import { useDetailParam } from '@/hooks/useDetailParam';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button, IconButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SmartImage } from '@/components/ui/SmartImage';
import { daysBetween, formatDate } from '@/lib/date';
import { cn } from '@/lib/cn';
import { TIMELINE_CATEGORY_META } from './config';
import { TimelineForm } from './TimelineForm';

export default function TimelinePage() {
  useDocumentTitle('Timeline');
  const { items, loading } = useStore('timeline');
  const editor = useEditor<TimelineEvent>();
  const detail = useDetailParam();
  const actions = useEntityActions(timelineRepository, 'Moment');
  const events = useMemo(() => [...items].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)), [items]);

  // Deep links (search) scroll to and highlight the event instead of opening a dialog.
  useEffect(() => {
    if (!detail.id || loading) return;
    document.getElementById(`moment-${detail.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [detail.id, loading]);

  return (
    <>
      <PageHeader
        emoji="💞"
        kicker="物語"
        title="Unsere Timeline"
        subtitle="Unsere Geschichte – Kapitel für Kapitel."
        actions={
          <Button icon={Plus} onClick={editor.openNew}>
            Moment hinzufügen
          </Button>
        }
      />
      {!loading && events.length === 0 ? (
        <EmptyState emoji="💞" title="Unsere Geschichte wartet" text="Fügt euren ersten gemeinsamen Moment hinzu." action={<Button onClick={editor.openNew}>Ersten Moment eintragen</Button>} />
      ) : (
        <ol className="relative max-w-3xl">
          {events.map((event) => {
            const meta = TIMELINE_CATEGORY_META[event.category];
            const day = daysBetween(COUPLE.specialDate, event.date);
            const special = event.date === COUPLE.specialDate;
            return (
              <li key={event.id} id={`moment-${event.id}`} className="group grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
                <time dateTime={event.date} className="pt-0.5 text-right text-sm font-medium tabular-nums text-muted">
                  {formatDate(event.date)}
                  {day > 0 && <span className="block text-xs font-normal text-muted/70">Tag {day}</span>}
                </time>
                <article
                  className={cn(
                    'relative border-l border-line pb-10 pl-6 animate-fade-up',
                    detail.id === event.id && 'rounded-r-xl bg-surface-2',
                  )}
                >
                  <span
                    className={cn('absolute -left-[5px] top-1.5 size-[9px] rounded-full ring-4 ring-bg', special ? 'bg-rose' : 'bg-ink')}
                    aria-hidden
                  />
                  <p className="text-xs text-muted">{meta.label}</p>
                  <h2 className="mt-0.5 text-lg font-semibold">{event.title}</h2>
                  {event.description && <p className="mt-1 max-w-prose whitespace-pre-line text-[15px] text-muted">{event.description}</p>}
                  {event.imageUrl && (
                    <SmartImage src={event.imageUrl} alt={event.title} aspect="aspect-[16/9]" fallbackEmoji={meta.emoji} className="mt-4 max-w-xl rounded-xl" />
                  )}
                  <div className="mt-2 flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                    <IconButton icon={Pencil} label={`${event.title} bearbeiten`} onClick={() => editor.openEdit(event)} className="size-8" />
                    <IconButton icon={Trash2} label={`${event.title} löschen`} onClick={() => void actions.remove(event, event.title)} className="size-8" />
                  </div>
                </article>
              </li>
            );
          })}
          <li className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
            <span />
            <p className="border-l border-dashed border-line pb-2 pl-6 text-sm text-muted">Die schönsten Kapitel kommen noch.</p>
          </li>
        </ol>
      )}
      {editor.open && <TimelineForm event={editor.entity} onClose={editor.close} onSave={(draft, id) => actions.save(draft, id)} />}
    </>
  );
}
