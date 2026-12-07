/**
 * GET /api/photo?id=<id>  → the encrypted photo bytes
 * PUT /api/photo?id=<id>  ← encrypted photo bytes (application/octet-stream)
 *
 * Photos are encrypted in the browser with the same key as the shared state;
 * the server only stores ciphertext. Ids are random, photos never change.
 */
import { authorize, connectRedis, CORS_HEADERS, json, KEYS, preflight, type Redis } from './_lib.js';

/** ~1.4 MB of ciphertext – the app sends about 250 KB per photo. */
export const MAX_PHOTO_BYTES = 1_400_000;
const ID = /^[0-9a-f]{32}$/;

function photoId(request: Request): string | null {
  const id = new URL(request.url).searchParams.get('id');
  return id && ID.test(id) ? id : null;
}

export async function handleGetPhoto(request: Request, redis: Redis | null): Promise<Response> {
  if (!redis) return json({ error: 'not-configured' }, 503);
  const denied = await authorize(request, redis);
  if (denied) return denied;
  const id = photoId(request);
  if (!id) return json({ error: 'bad-request' }, 400);
  const stored = (await redis(['GET', KEYS.photo(id)])) as string | null;
  if (!stored) return json({ error: 'not-found' }, 404);
  return new Response(Buffer.from(stored, 'base64'), {
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, max-age=31536000, immutable' },
  });
}

export async function handlePutPhoto(request: Request, redis: Redis | null): Promise<Response> {
  if (!redis) return json({ error: 'not-configured' }, 503);
  const denied = await authorize(request, redis);
  if (denied) return denied;
  const id = photoId(request);
  if (!id) return json({ error: 'bad-request' }, 400);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length === 0) return json({ error: 'bad-request' }, 400);
  if (bytes.length > MAX_PHOTO_BYTES) return json({ error: 'too-large' }, 413);
  // NX: an id is written once; a retry of the same upload is harmless.
  await redis(['SET', KEYS.photo(id), bytes.toString('base64'), 'NX']);
  return json({ id });
}

function serverError(error: unknown): Response {
  console.error('photo API failed', error);
  return json({ error: 'server' }, 500);
}

export function OPTIONS(): Response {
  return preflight();
}

export function GET(request: Request): Promise<Response> {
  return handleGetPhoto(request, connectRedis()).catch(serverError);
}

export function PUT(request: Request): Promise<Response> {
  return handlePutPhoto(request, connectRedis()).catch(serverError);
}
