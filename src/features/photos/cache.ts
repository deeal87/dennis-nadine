/**
 * Local photo cache in its own small IndexedDB database:
 * - "blobs": decrypted photos by id (so each photo is downloaded only once)
 * - "pending": photos taken on this device that still need uploading
 */
type StoreName = 'blobs' | 'pending';

const DB = 'dn-photos';
let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      for (const name of ['blobs', 'pending']) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opening = null;
      reject(request.error ?? new Error('Fotospeicher nicht verfügbar'));
    };
  });
  return opening;
}

async function run<T>(store: StoreName, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = action(db.transaction(store, mode).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const photoCache = {
  get: (store: StoreName, id: string) => run<Blob | undefined>(store, 'readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>),
  put: (store: StoreName, id: string, blob: Blob) => run(store, 'readwrite', (s) => s.put(blob, id)).then(() => undefined),
  delete: (store: StoreName, id: string) => run(store, 'readwrite', (s) => s.delete(id)).then(() => undefined),
  keys: (store: StoreName) => run(store, 'readonly', (s) => s.getAllKeys()).then((keys) => keys.map(String)),
};

/** Test helper. */
export function resetPhotoCacheForTests(): void {
  opening = null;
}
