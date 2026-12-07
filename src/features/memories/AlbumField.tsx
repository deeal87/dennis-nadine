import { useId } from 'react';
import { TextField } from '@/components/ui/form';

/** Free album name with the existing albums as suggestions. */
export function AlbumField({ value, albums, onChange }: { value: string; albums: readonly string[]; onChange: (value: string) => void }) {
  const listId = useId();
  return (
    <>
      <TextField label="Album" hint="z. B. „Japan 2027“ – neue Alben entstehen einfach durch Eintippen" value={value} onChange={onChange} list={listId} maxLength={80} />
      <datalist id={listId}>
        {albums.map((album) => (
          <option key={album} value={album} />
        ))}
      </datalist>
    </>
  );
}
