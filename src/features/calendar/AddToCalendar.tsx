import { useState } from 'react';
import { CalendarHeart, Flag, Images, MapPin, type LucideIcon } from 'lucide-react';
import { bucketRepository, dateRepository, memoryRepository, timelineRepository } from '@/data/repositories';
import { useEntityActions } from '@/hooks/useEntityActions';
import { Modal } from '@/components/ui/Modal';
import { formatDate } from '@/lib/date';
import { DateForm } from '../dates/DateForm';
import { TimelineForm } from '../timeline/TimelineForm';
import { MemoryForm } from '../memories/MemoryForm';
import { BucketForm } from '../bucket-list/BucketForm';

type Kind = 'date' | 'timeline' | 'memory' | 'bucket';

const KINDS: Array<{ id: Kind; icon: LucideIcon; label: string; hint: string }> = [
  { id: 'date', icon: MapPin, label: 'Date', hint: 'Geplant oder schon erlebt – mit Ort' },
  { id: 'timeline', icon: CalendarHeart, label: 'Besonderer Moment', hint: 'Für eure Timeline, kommt jedes Jahr als Jahrestag' },
  { id: 'memory', icon: Images, label: 'Erinnerung', hint: 'Mit Fotos, Reels oder ein paar Zeilen' },
  { id: 'bucket', icon: Flag, label: 'Bucket-List-Ziel', hint: 'Ein Traum mit Wunschtermin' },
];

/** "+ Termin": pick what to add, then the usual form opens with the day already filled in. */
export function AddToCalendar({ day, onClose }: { day: string; onClose: () => void }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const dates = useEntityActions(dateRepository, 'Date');
  const moments = useEntityActions(timelineRepository, 'Moment');
  const memories = useEntityActions(memoryRepository, 'Erinnerung');
  const dreams = useEntityActions(bucketRepository, 'Traum');

  if (kind === 'date') return <DateForm defaultDate={day} onClose={onClose} onSave={(draft) => dates.save(draft)} />;
  if (kind === 'timeline') return <TimelineForm defaultDate={day} onClose={onClose} onSave={(draft) => moments.save(draft)} />;
  if (kind === 'memory') return <MemoryForm defaultDate={day} onClose={onClose} onSave={(draft) => memories.save(draft)} />;
  if (kind === 'bucket') return <BucketForm defaultDate={day} onClose={onClose} onSave={(draft) => dreams.save(draft)} />;

  return (
    <Modal open onClose={onClose} title="Was möchtet ihr eintragen?" description={formatDate(day, true)} size="sm">
      <ul className="-mx-2 flex flex-col">
        {KINDS.map(({ id, icon: Icon, label, hint }) => (
          <li key={id}>
            <button type="button" onClick={() => setKind(id)} className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-surface-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2">
                <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-medium">{label}</span>
                <span className="block text-[13px] text-muted">{hint}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
