import { fileToDataUrl } from '@/lib/image';
import { addPhoto, canSharePhotos } from './photos';

/** Stores several photos one after another; reports progress. */
export async function storePhotos(files: readonly File[], onProgress?: (done: number) => void): Promise<string[]> {
  const shared = await canSharePhotos();
  const refs: string[] = [];
  for (const file of files) {
    refs.push(shared ? await addPhoto(file) : await fileToDataUrl(file));
    onProgress?.(refs.length);
  }
  return refs;
}

/** The day a photo was taken (approximated by the file date), as YYYY-MM-DD. */
export function fileDay(file: File): string {
  const d = new Date(file.lastModified || Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
