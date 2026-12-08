import { pbkdf2Sync } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { isValidKey, type Redis } from './_lib.js';
import { handleGet, handlePut } from './state.js';
import { handleGetPhoto, handlePutPhoto, MAX_PHOTO_BYTES } from './photo.js';
import { expandMapsLink } from './maps-link.js';

/** In-memory stand-in for the few Redis commands the API uses. */
function fakeRedis(): Redis & { store: Map<string, string> } {
  const store = new Map<string, string>();
  const redis = (async (command: Array<string | number>) => {
    const [name, ...args] = command.map(String);
    switch (name) {
      case 'GET':
        return store.get(args[0]!) ?? null;
      case 'SET':
        if (args[2] === 'NX' && store.has(args[0]!)) return null;
        store.set(args[0]!, args[1]!);
        return 'OK';
      case 'INCR': {
        const next = Number(store.get(args[0]!) ?? 0) + 1;
        store.set(args[0]!, String(next));
        return next;
      }
      case 'EXPIRE':
        return 1;
      case 'EVAL': {
        const [, , versionKey, stateKey, metaKey, previousKey, base, data, meta] = args;
        const current = Number(store.get(versionKey!) ?? 0);
        if (current !== Number(base)) return -1;
        if (store.has(stateKey!)) store.set(previousKey!, store.get(stateKey!)!);
        store.set(stateKey!, data!);
        store.set(metaKey!, meta!);
        store.set(versionKey!, String(current + 1));
        return current + 1;
      }
      default:
        throw new Error(`unsupported ${name}`);
    }
  }) as Redis & { store: Map<string, string> };
  redis.store = store;
  return redis;
}

// A test password, unrelated to the real one.
const TEST_KEY = pbkdf2Sync('test-password', 'dennis-nadine|api', 1000, 32, 'sha256').toString('hex');
process.env.DN_API_KEY_SHA256 = '';

function req(method: string, body?: unknown, key = TEST_KEY, query = ''): Request {
  return new Request(`https://example.test/api/state${query}`, {
    method,
    headers: { 'x-dn-key': key, 'content-type': 'application/json', 'x-forwarded-for': '1.2.3.4' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe('state API', () => {
  let redis: ReturnType<typeof fakeRedis>;
  beforeEach(async () => {
    redis = fakeRedis();
    const { createHash } = await import('node:crypto');
    process.env.DN_API_KEY_SHA256 = createHash('sha256').update(TEST_KEY).digest('hex');
  });

  it('says when no database is connected', async () => {
    expect((await handleGet(req('GET'), null)).status).toBe(503);
  });

  it('starts empty, saves with version check and reports conflicts', async () => {
    const first = await (await handleGet(req('GET'), redis)).json();
    expect(first).toMatchObject({ version: 0, data: null });

    const saved = await handlePut(req('PUT', { baseVersion: 0, data: 'cipher-1', savedBy: 'nadine' }), redis);
    expect(await saved.json()).toMatchObject({ version: 1, meta: { savedBy: 'nadine' } });

    const stale = await handlePut(req('PUT', { baseVersion: 0, data: 'cipher-x' }), redis);
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ version: 1, data: 'cipher-1' });

    expect((await handlePut(req('PUT', { baseVersion: 1, data: 'cipher-2' }), redis)).status).toBe(200);
    expect(redis.store.get('dn:state:previous')).toBe('cipher-1');
  });

  it('answers cheaply when nothing changed', async () => {
    await handlePut(req('PUT', { baseVersion: 0, data: 'c' }), redis);
    expect(await (await handleGet(req('GET', undefined, TEST_KEY, '?since=1'), redis)).json()).toEqual({ version: 1, unchanged: true });
    expect(await (await handleGet(req('GET', undefined, TEST_KEY, '?since=0'), redis)).json()).toMatchObject({ version: 1, data: 'c' });
  });

  it('rejects wrong keys and slows down guessing', async () => {
    const wrong = 'f'.repeat(64);
    expect((await handleGet(req('GET', undefined, wrong), redis)).status).toBe(401);
    for (let i = 0; i < 25; i++) await handleGet(req('GET', undefined, wrong), redis);
    expect((await handleGet(req('GET'), redis)).status).toBe(429);
  });

  it('validates the request body', async () => {
    expect((await handlePut(req('PUT', { data: 'x' }), redis)).status).toBe(400);
    expect(isValidKey('nope')).toBe(false);
  });

  it('stores and returns encrypted photos', async () => {
    const id = 'a'.repeat(32);
    const photoReq = (method: string, body?: BodyInit, photo = id) =>
      new Request(`https://example.test/api/photo?id=${photo}`, { method, headers: { 'x-dn-key': TEST_KEY, 'x-forwarded-for': '1.2.3.4' }, body });
    expect((await handleGetPhoto(photoReq('GET'), redis)).status).toBe(404);
    expect((await handlePutPhoto(photoReq('PUT', new Uint8Array([1, 2, 3])), redis)).status).toBe(200);
    const got = await handleGetPhoto(photoReq('GET'), redis);
    expect([...new Uint8Array(await got.arrayBuffer())]).toEqual([1, 2, 3]);
    // Ids are written once.
    await handlePutPhoto(photoReq('PUT', new Uint8Array([9])), redis);
    expect([...new Uint8Array(await (await handleGetPhoto(photoReq('GET'), redis)).arrayBuffer())]).toEqual([1, 2, 3]);
    expect((await handlePutPhoto(photoReq('PUT', new Uint8Array(1), 'nope'), redis)).status).toBe(400);
    expect((await handlePutPhoto(photoReq('PUT', new Uint8Array(MAX_PHOTO_BYTES + 1), 'b'.repeat(32)), redis)).status).toBe(413);
  });

  it('expands short Google Maps links but nothing else', async () => {
    const hops: Record<string, string> = {
      'https://maps.app.goo.gl/abc': 'https://www.google.com/maps/place/Seasons/@51.43,6.76,17z/data=!3d51.4321!4d6.7654',
    };
    const fake = (async (input: URL | string) => {
      const next = hops[String(input)];
      return new Response(null, next ? { status: 302, headers: { location: next } } : { status: 200 });
    }) as typeof fetch;
    expect(await expandMapsLink('https://maps.app.goo.gl/abc', fake)).toContain('!3d51.4321!4d6.7654');
    expect(await expandMapsLink('https://evil.example/abc', fake)).toBeNull();
    expect(await expandMapsLink('http://maps.app.goo.gl/abc', fake)).toBeNull();
  });
});
