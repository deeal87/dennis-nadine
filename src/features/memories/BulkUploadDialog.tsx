import { useMemo, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle } from 'lucide-react';
import { MEMORY_CATEGORIES, type Memory, type MemoryCategory } from '@/types/models';
import type { Draft } from '@/data/repositories';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { FormGrid, SelectField, TextField } from '@/components/ui/form';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { fileDay, storePhotos } from '../photos/uploadMany';
import { MEMORY_CATEGORY_META } from './config';
import { AlbumField } from './AlbumField';

type Mode = 'each' | 'one';

interface BulkUploadDialogProps {
  albums: string[];
  onClose: () => void;
  onCreate: (drafts: Draft<Memory>[]) => Promise<unknown>;
}

const CATEGORY_OPTIONS = MEMORY_CATEGORIES.map((c) => ({ value: c, label: MEMORY_CATEGORY_META[c].label }));

/** Several photos at once: one memory per photo, or one memory with all of them – into an album. */
export function BulkUploadDialog({ albums, onClose, onCreate }: BulkUploadDialogProps) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<Mode>('each');
  const [album, setAlbum] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('alltag');
  const [progress, setProgress] = useState<number | null>(null);
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  const firstDay = files.map(fileDay).sort()[0];

  const pick = (list: FileList | null) => setFiles([...(list ?? [])].filter((f) => f.type.startsWith('image/')));

  const save = async () => {
    if (!files.length) return;
    setProgress(0);
    try {
      const refs = await storePhotos(files, setProgress);
      const base = { category, album: album.trim() || undefined };
      const drafts: Draft<Memory>[] =
        mode === 'one'
          ? [{ ...base, title: title.trim() || album.trim() || 'Unsere Fotos', date: firstDay, imageUrl: refs[0], images: refs.slice(1) }]
          : refs.map((ref, i) => ({
              ...base,
              title: title.trim() || album.trim() || `Foto vom ${formatDate(fileDay(files[i]!))}`,
              date: fileDay(files[i]!),
              imageUrl: ref,
            }));
      await onCreate(drafts);
      toast({ message: mode === 'one' ? `Erinnerung mit ${refs.length} Fotos gespeichert` : `${refs.length} Erinnerungen gespeichert` });
      onClose();
    } catch (error) {
      toast({ tone: 'error', message: error instanceof Error ? error.message : 'Fotos konnten nicht gespeichert werden.' });
      setProgress(null);
    }
  };

  const busy = progress !== null;
  return (
    <Modal
      open
      onClose={busy ? () => undefined : onClose}
      title="Mehrere Fotos hochladen"
      description="Wählt beliebig viele Fotos aus und packt sie in ein Album."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Abbrechen
          </Button>
          <Button onClick={() => void save()} disabled={!files.length || busy}>
            {busy ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden /> {progress} / {files.length}
              </>
            ) : (
              `${files.length || ''} ${files.length === 1 ? 'Foto' : 'Fotos'} speichern`.trim()
            )}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line p-4 text-sm text-muted transition hover:border-ink/30 hover:text-ink"
        >
          <ImagePlus className="size-6" strokeWidth={1.75} aria-hidden />
          {files.length ? `${files.length} Fotos ausgewählt – andere wählen` : 'Fotos auswählen'}
        </button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => pick(e.target.files)} />

        {files.length > 0 && (
          <ul className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
            {previews.map((url, i) => (
              <li key={url}>
                <img src={url} alt={`Auswahl ${i + 1}`} className="aspect-square w-full rounded-md object-cover" />
              </li>
            ))}
          </ul>
        )}

        <fieldset className="grid grid-cols-2 gap-1 rounded-xl bg-surface-2 p-1" disabled={busy}>
          <legend className="sr-only">Wie speichern?</legend>
          {(
            [
              ['each', 'Ein Eintrag pro Foto'],
              ['one', 'Ein Eintrag mit allen Fotos'],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={cn(
                'flex min-h-10 cursor-pointer items-center justify-center rounded-lg px-3 text-center text-[13px] font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink/30',
                mode === value ? 'bg-surface text-ink shadow-[var(--shadow-soft)]' : 'text-muted hover:text-ink',
              )}
            >
              <input type="radio" name="bulk-mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </fieldset>

        <AlbumField value={album} albums={albums} onChange={setAlbum} />
        <FormGrid>
          <TextField
            label={mode === 'one' ? 'Titel' : 'Titel (optional)'}
            value={title}
            onChange={setTitle}
            placeholder={mode === 'one' ? album || 'Unsere Fotos' : 'sonst Album oder Datum'}
          />
          <SelectField label="Kategorie" value={category} options={CATEGORY_OPTIONS} onChange={setCategory} />
        </FormGrid>
      </div>
    </Modal>
  );
}
