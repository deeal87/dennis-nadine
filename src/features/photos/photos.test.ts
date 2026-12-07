import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { freshDatabase } from '@/test/db';
import { settingsRepository } from '@/data/repositories';
import { photoCache, resetPhotoCacheForTests } from './cache';
import { isPhotoRef, photoUrl, uploadPendingPhotos } from './photos';

describe('shared photos', () => {
  const server = new Map<string, Uint8Array<ArrayBuffer>>();

  beforeEach(async () => {
    await freshDatabase();
    globalThis.indexedDB = new IDBFactory();
    resetPhotoCacheForTests();
    server.clear();
    const syncKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await settingsRepository.update({ apiKey: 'k', syncKey, userName: 'dennis' });
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
      const id = new URL(String(input), 'https://x.test').searchParams.get('id')!;
      if (init?.method === 'PUT') {
        server.set(id, new Uint8Array(init.body as Uint8Array<ArrayBuffer>));
        return Response.json({ id });
      }
      const bytes = server.get(id);
      return bytes ? new Response(bytes) : Response.json({ error: 'not-found' }, { status: 404 });
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('recognises references', () => {
    expect(isPhotoRef(`photo:${'a'.repeat(32)}`)).toBe(true);
    expect(isPhotoRef('https://example.com/a.jpg')).toBe(false);
  });

  it('uploads encrypted and loads on another device', async () => {
    const id = 'b'.repeat(32);
    const original = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
    await photoCache.put('pending', id, original);
    await uploadPendingPhotos();
    expect(await photoCache.keys('pending')).toEqual([]);
    // The server never sees the plain bytes.
    expect([...server.get(id)!]).not.toEqual([1, 2, 3, 4]);

    // "Other device": empty local cache, same key.
    await photoCache.delete('blobs', id);
    const url = await photoUrl(`photo:${id}`);
    expect(url).toMatch(/^blob:/);
    const restored = new Uint8Array(await (await photoCache.get('blobs', id))!.arrayBuffer());
    expect([...restored]).toEqual([1, 2, 3, 4]);
  });

  it('reports photos the server does not have', async () => {
    expect(await photoUrl(`photo:${'c'.repeat(32)}`)).toBeNull();
  });
});
