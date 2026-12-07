import { useMemo, useState } from 'react';
import { Images, Plus } from 'lucide-react';
import { MEMORY_CATEGORIES, type Memory } from '@/types/models';
import { memoryRepository } from '@/data/repositories';
import { useStore } from '@/hooks/useStore';
import { useEditor } from '@/hooks/useEditor';
import { useEntityActions } from '@/hooks/useEntityActions';
import { useDetailParam } from '@/hooks/useDetailParam';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { FilterChips } from '@/components/ui/FilterChips';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tag } from '@/components/ui/Tag';
import { EditDeleteActions, MediaCard } from '@/components/cards/MediaCard';
import { DetailModal, DetailSection } from '@/components/cards/DetailModal';
import { MediaPreview, PlatformBadge } from '@/components/media/MediaPreview';
import { applyFilter, type FilterDef } from '@/lib/filters';
import { formatDate } from '@/lib/date';
import { MEMORY_CATEGORY_META } from './config';
import { MemoryForm } from './MemoryForm';
import { BulkUploadDialog } from './BulkUploadDialog';
import { Lightbox } from '@/components/media/Lightbox';
import { SmartImage } from '@/components/ui/SmartImage';
import { cn } from '@/lib/cn';

const FILTERS: readonly FilterDef<Memory>[] = [
  { id: 'all', label: 'Alle', matches: () => true },
  ...MEMORY_CATEGORIES.map((c) => ({ id: c, label: MEMORY_CATEGORY_META[c].label, emoji: MEMORY_CATEGORY_META[c].emoji, matches: (m: Memory) => m.category === c })),
  { id: 'social', label: 'Social Media', emoji: '📱', matches: (m) => !!(m.instagramUrl || m.tiktokUrl) },
];

/** Varying, deterministic aspect ratios give the gallery its masonry rhythm without layout shift. */
const ASPECTS = ['aspect-[4/5]', 'aspect-square', 'aspect-[4/3]', 'aspect-[3/4]'];
const aspectFor = (id: string) => ASPECTS[[...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % ASPECTS.length];

export default function MemoriesPage() {
  useDocumentTitle('Memories');
  const { items, loading } = useStore('memories');
  const editor = useEditor<Memory>();
  const detail = useDetailParam();
  const actions = useEntityActions(memoryRepository, 'Erinnerung');
  const [filter, setFilter] = useState('all');
  const [album, setAlbum] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);

  const albums = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of items) if (m.album) counts.set(m.album, (counts.get(m.album) ?? 0) + 1);
    return [...counts].sort((a, b) => a[0].localeCompare(b[0], 'de'));
  }, [items]);
  const albumNames = albums.map(([name]) => name);

  const visible = useMemo(
    () =>
      applyFilter(items, FILTERS, filter)
        .filter((m) => album === null || m.album === album)
        .sort((a, b) => (b.date ?? b.createdAt).localeCompare(a.date ?? a.createdAt)),
    [items, filter, album],
  );
  const selected = items.find((m) => m.id === detail.id);
  const gallery = selected ? [selected.imageUrl, ...(selected.images ?? [])].filter((src): src is string => !!src) : [];
  const remove = async (memory: Memory) => {
    if (await actions.remove(memory, memory.title)) detail.close();
  };

  return (
    <>
      <PageHeader
        emoji="📸"
        kicker="思い出"
        title="Unsere Erinnerungen"
        subtitle="Fotos, Reels und kleine Momente, die wir nie vergessen wollen."
        actions={
          <>
            <Button variant="secondary" icon={Images} onClick={() => setBulkOpen(true)}>
              Mehrere Fotos
            </Button>
            <Button icon={Plus} onClick={editor.openNew}>
              Erinnerung hinzufügen
            </Button>
          </>
        }
      />
      <div className="flex flex-col gap-4">
        {albums.length > 0 && (
          <div role="group" aria-label="Alben" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {[[null, 'Alle Alben', items.length] as const, ...albums.map(([name, count]) => [name, name, count] as const)].map(([value, label, count]) => (
              <button
                key={label}
                type="button"
                aria-pressed={album === value}
                onClick={() => setAlbum(value)}
                className={cn(
                  'inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition',
                  album === value ? 'border-rose bg-rose-soft text-rose' : 'border-line text-muted hover:border-ink/25 hover:text-ink',
                )}
              >
                <Images className="size-3.5" aria-hidden />
                {label}
                <span className="tabular-nums opacity-60">{count}</span>
              </button>
            ))}
          </div>
        )}
        <FilterChips label="Erinnerungen filtern" filters={FILTERS} value={filter} onChange={setFilter} items={items} />
        {!loading && items.length === 0 ? (
          <EmptyState
            emoji="📷"
            title="Unser Album ist noch leer"
            text="Haltet euren ersten gemeinsamen Moment fest – mit Foto, Instagram- oder TikTok-Link."
            action={
              <Button icon={Plus} onClick={editor.openNew}>
                Erste Erinnerung speichern
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <p className="py-10 text-center text-muted">In dieser Kategorie gibt es noch keine Erinnerung.</p>
        ) : (
          <ul className="columns-1 gap-4 min-[480px]:columns-2 lg:columns-3">
            {visible.map((memory) => {
              const category = MEMORY_CATEGORY_META[memory.category];
              return (
                <li key={memory.id} className="mb-4 break-inside-avoid">
                  <MediaCard
                    title={memory.title}
                    onOpen={() => detail.open(memory.id)}
                    image={memory.imageUrl}
                    fallbackEmoji={memory.instagramUrl || memory.tiktokUrl ? '📱' : category.emoji}
                    aspect={aspectFor(memory.id)}
                    badges={
                      <>
                        <Tag tone="rose">
                          {category.label}
                        </Tag>
                        <PlatformBadge url={memory.instagramUrl ?? memory.tiktokUrl} />
                      </>
                    }
                    corner={
                      memory.images?.length ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-2 py-1 text-xs font-medium text-white backdrop-blur">
                          <Images className="size-3.5" aria-hidden /> {memory.images.length + (memory.imageUrl ? 1 : 0)}
                        </span>
                      ) : undefined
                    }
                    footer={
                      <>
                        {memory.date && <span className="text-sm font-medium text-muted">{formatDate(memory.date)}</span>}
                        <EditDeleteActions label={memory.title} onEdit={() => editor.openEdit(memory)} onDelete={() => void remove(memory)} />
                      </>
                    }
                  >
                    {memory.album && <p className="text-rose">{memory.album}</p>}
                    {memory.description && <p className="line-clamp-2">{memory.description}</p>}
                  </MediaCard>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {selected && (
        <DetailModal
          open
          onClose={detail.close}
          title={selected.title}
          image={selected.imageUrl}
          hideImage={gallery.length !== 1}
          fallbackEmoji={MEMORY_CATEGORY_META[selected.category].emoji}
          badges={
            <Tag tone="rose">
              {MEMORY_CATEGORY_META[selected.category].label}
            </Tag>
          }
          subtitle={[formatDate(selected.date, true), selected.album].filter(Boolean).join(' · ')}
          onEdit={() => editor.openEdit(selected)}
          onDelete={() => void remove(selected)}
        >
          {gallery.length > 1 && (
            <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {gallery.map((src, i) => (
                <li key={`${src.slice(0, 48)}-${i}`}>
                  <button type="button" onClick={() => setViewer(i)} className="block w-full overflow-hidden rounded-lg" aria-label={`Foto ${i + 1} groß anzeigen`}>
                    <SmartImage src={src} alt={`${selected.title}, Foto ${i + 1}`} aspect="aspect-square" className="transition hover:scale-[1.03]" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {selected.description && (
            <DetailSection title="Beschreibung">
              <p className="whitespace-pre-line">{selected.description}</p>
            </DetailSection>
          )}
          {[selected.instagramUrl, selected.tiktokUrl].filter(Boolean).map((url) => (
            <MediaPreview key={url} url={url} title={selected.title} date={selected.date} />
          ))}
        </DetailModal>
      )}

      {selected && viewer !== null && <Lightbox images={gallery} start={viewer} title={selected.title} onClose={() => setViewer(null)} />}
      {bulkOpen && <BulkUploadDialog albums={albumNames} onClose={() => setBulkOpen(false)} onCreate={(drafts) => memoryRepository.createMany(drafts)} />}
      {editor.open && <MemoryForm memory={editor.entity} albums={albumNames} onClose={editor.close} onSave={(draft, id) => actions.save(draft, id)} />}
    </>
  );
}
