/**
 * Shared photos. A photo is stored as the reference "photo:<id>" in any image
 * field; the bytes are encrypted with the shared key and kept on the server,
 * so every device sees them. Photos taken offline wait locally and upload later.
 */
import { settingsRepository } from '@/data/repositories';
import { compressPhoto } from '@/lib/image';
import { toHex } from '../sync/crypto';
import { getPhoto, putPhoto } from '../sync/api';
import { photoCache } from './cache';

export const PHOTO_PREFIX = 'photo:';
const IV_BYTES = 12;

export const isPhotoRef = (value?: string): value is string => !!value && /^photo:[0-9a-f]{32}$/.test(value);
const idOf = (ref: string) => ref.slice(PHOTO_PREFIX.length);

async function keys(): Promise<{ apiKey?: string; syncKey?: CryptoKey }> {
  const { apiKey, syncKey } = await settingsRepository.get();
  return { apiKey, syncKey };
}

async function encrypt(blob: Blob, key: CryptoKey): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await blob.arrayBuffer()));
  const out = new Uint8Array(IV_BYTES + cipher.length);
  out.set(iv);
  out.set(cipher, IV_BYTES);
  return out;
}

async function decrypt(bytes: Uint8Array<ArrayBuffer>, key: CryptoKey): Promise<Blob> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, IV_BYTES) }, key, bytes.slice(IV_BYTES));
  return new Blob([plain], { type: 'image/jpeg' });
}

/** True when this device can share photos (signed in with the shared key). */
export async function canSharePhotos(): Promise<boolean> {
  const { apiKey, syncKey } = await keys();
  return !!apiKey && !!syncKey;
}

/** Compresses, stores locally and starts the upload. Returns the reference to save in the entry. */
export async function addPhoto(file: Blob): Promise<string> {
  const blob = await compressPhoto(file);
  const id = toHex(crypto.getRandomValues(new Uint8Array(16)));
  await photoCache.put('blobs', id, blob);
  await photoCache.put('pending', id, blob);
  void uploadPendingPhotos();
  return PHOTO_PREFIX + id;
}

let uploading: Promise<void> | null = null;

/** Uploads every photo still waiting on this device; safe to call often. */
export function uploadPendingPhotos(): Promise<void> {
  uploading ??= (async () => {
    const { apiKey, syncKey } = await keys();
    if (!apiKey || !syncKey) return;
    for (const id of await photoCache.keys('pending')) {
      const blob = await photoCache.get('pending', id);
      if (!blob) continue;
      try {
        await putPhoto(apiKey, id, await encrypt(blob, syncKey));
        await photoCache.delete('pending', id);
      } catch {
        return; // offline or not configured – try again with the next sync
      }
    }
  })().finally(() => {
    uploading = null;
  });
  return uploading;
}

const urls = new Map<string, Promise<string | null>>();

/** A displayable URL for a photo reference, or null if it can't be loaded (yet). */
export function photoUrl(ref: string): Promise<string | null> {
  const id = idOf(ref);
  let pending = urls.get(id);
  if (!pending) {
    pending = (async () => {
      let blob = await photoCache.get('blobs', id).catch(() => undefined);
      if (!blob) {
        const { apiKey, syncKey } = await keys();
        if (!apiKey || !syncKey) return null;
        const bytes = await getPhoto(apiKey, id).catch(() => null);
        if (!bytes) return null;
        blob = await decrypt(bytes, syncKey).catch(() => undefined);
        if (!blob) return null;
        await photoCache.put('blobs', id, blob).catch(() => undefined);
      }
      return URL.createObjectURL(blob);
    })();
    // Failed lookups are retried next time instead of being remembered.
    void pending.then((url) => url === null && urls.delete(id));
    urls.set(id, pending);
  }
  return pending;
}
