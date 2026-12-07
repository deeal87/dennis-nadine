import { useRef, useState } from 'react';
import { ImagePlus, LoaderCircle, X } from 'lucide-react';
import { SmartImage } from '@/components/ui/SmartImage';
import { IconButton } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { storePhotos } from '../photos/uploadMany';

/** Extra photos of a memory: add several at once, remove single ones. */
export function GalleryField({ value, onChange }: { value: string[]; onChange: (value: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const add = async (files: FileList | null) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    try {
      const refs = await storePhotos(list, (done) => setBusy(`${done}/${list.length}`));
      onChange([...value, ...refs]);
    } catch (error) {
      toast({ tone: 'error', message: error instanceof Error ? error.message : 'Fotos konnten nicht geladen werden.' });
    } finally {
      setBusy(null);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-medium">Weitere Fotos {value.length > 0 && <span className="text-muted">({value.length})</span>}</legend>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {value.map((src, index) => (
          <li key={`${src.slice(0, 48)}-${index}`} className="relative">
            <SmartImage src={src} alt={`Foto ${index + 1}`} aspect="aspect-square" className="rounded-lg" />
            <IconButton
              icon={X}
              label={`Foto ${index + 1} entfernen`}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="absolute -right-1.5 -top-1.5 size-7 bg-surface shadow-[var(--shadow-soft)] [&_svg]:size-3.5"
            />
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={!!busy}
            className="grid aspect-square w-full place-items-center rounded-lg border border-dashed border-line text-muted transition hover:border-ink/30 hover:text-ink"
          >
            {busy ? (
              <span className="flex flex-col items-center gap-1 text-xs">
                <LoaderCircle className="size-5 animate-spin" aria-hidden />
                {busy}
              </span>
            ) : (
              <span className="flex flex-col items-center gap-1 text-xs">
                <ImagePlus className="size-5" aria-hidden />
                Hinzufügen
              </span>
            )}
          </button>
        </li>
      </ul>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void add(e.target.files)} />
    </fieldset>
  );
}
