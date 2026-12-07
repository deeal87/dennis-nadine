import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetConnectionForTests } from '@/data/database';
import { animeRepository, settingsRepository } from '@/data/repositories';
import { setCurrentUser } from '@/data/currentUser';
import { resetEngineForTests, syncNow, trackLocalChanges } from './engine';
import { getSyncStatus, setSyncStatus } from './status';

/** Minimal in-memory version of /api/state (compare-and-set on the version). */
function fakeServer() {
  const server = { version: 0, data: null as string | null, savedBy: undefined as string | undefined, puts: 0 };
  const handler = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input), 'https://example.test');
    if (new Headers(init?.headers).get('X-DN-Key') !== 'k') return Response.json({ error: 'unauthorized' }, { status: 401 });
    if ((init?.method ?? 'GET') === 'GET') {
      const since = url.searchParams.get('since');
      if (since !== null && Number(since) === server.version) return Response.json({ version: server.version, unchanged: true });
      return Response.json({ version: server.version, data: server.data, meta: { savedBy: server.savedBy } });
    }
    const body = JSON.parse(String(init!.body)) as { baseVersion: number; data: string; savedBy?: string };
    if (body.baseVersion !== server.version) {
      return Response.json({ version: server.version, data: server.data, meta: {} }, { status: 409 });
    }
    server.puts++;
    server.version++;
    server.data = body.data;
    server.savedBy = body.savedBy;
    return Response.json({ version: server.version, meta: {} });
  };
  return { server, handler };
}

/** Each "device" is its own IndexedDB. */
function device() {
  const factory = new IDBFactory();
  return async () => {
    await resetConnectionForTests();
    globalThis.indexedDB = factory;
  };
}

async function signInDevice(person: 'dennis' | 'nadine', key: CryptoKey) {
  await settingsRepository.update({ apiKey: 'k', syncKey: key, userName: person });
  setCurrentUser(person);
}

describe('sync engine', () => {
  let key: CryptoKey;
  let api: ReturnType<typeof fakeServer>;
  let untrack: () => void;

  beforeEach(async () => {
    key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    api = fakeServer();
    vi.stubGlobal('fetch', api.handler);
    resetEngineForTests();
    setSyncStatus({ phase: 'idle', pending: false });
    untrack = trackLocalChanges();
  });
  afterEach(() => {
    untrack();
    resetEngineForTests();
    vi.unstubAllGlobals();
  });

  it('shares edits and deletions between two devices without losing concurrent changes', async () => {
    const dennis = device();
    const nadine = device();

    await dennis();
    await signInDevice('dennis', key);
    const shared = await animeRepository.create({ title: 'Frieren', genres: [], status: 'planned' });
    await syncNow();
    expect(api.server.version).toBe(1);
    expect(api.server.data).not.toContain('Frieren'); // encrypted

    await nadine();
    await signInDevice('nadine', key);
    await syncNow();
    expect((await animeRepository.list()).map((a) => a.title)).toEqual(['Frieren']);

    // Both edit at the same time: Nadine adds one, Dennis deletes the shared one.
    await animeRepository.create({ title: 'Spy x Family', genres: [], status: 'planned' });
    await dennis();
    await animeRepository.remove(shared.id);
    await syncNow();
    await nadine();
    await syncNow();
    expect((await animeRepository.list()).map((a) => a.title)).toEqual(['Spy x Family']);

    await dennis();
    await syncNow();
    const titles = await animeRepository.list();
    expect(titles.map((a) => a.title)).toEqual(['Spy x Family']);
    expect(titles[0]!.updatedBy).toBe('nadine');
    expect(getSyncStatus()).toMatchObject({ phase: 'synced', pending: false });
  });

  it('does not upload when nothing changed', async () => {
    await device()();
    await signInDevice('dennis', key);
    await animeRepository.create({ title: 'Mob Psycho', genres: [], status: 'planned' });
    await syncNow();
    await syncNow();
    expect(api.server.puts).toBe(1);
  });

  it('reports a wrong login', async () => {
    await device()();
    await settingsRepository.update({ apiKey: 'wrong', syncKey: key, userName: 'dennis' });
    await syncNow();
    expect(getSyncStatus().phase).toBe('signed-out');
  });
});
