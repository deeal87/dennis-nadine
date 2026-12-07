/**
 * GET  /api/state[?since=<version>] → { version, data, meta } or 204 when unchanged
 * PUT  /api/state  { baseVersion, data, savedBy } → { version } or 409 with the newer state
 *
 * `data` is the shared state, already encrypted in the browser with a key derived
 * from the password – the server only stores ciphertext.
 */
import { authorize, connectRedis, json, KEYS, MAX_STATE_BYTES, preflight, SAVE_SCRIPT, type Redis } from './_lib.js';

interface Meta {
  savedBy?: string;
  savedAt?: string;
}

async function readState(redis: Redis) {
  const [version, data, meta] = (await Promise.all([redis(['GET', KEYS.version]), redis(['GET', KEYS.state]), redis(['GET', KEYS.meta])])) as Array<string | null>;
  return { version: Number(version ?? 0), data: data ?? null, meta: (meta ? JSON.parse(meta) : {}) as Meta };
}

export async function handleGet(request: Request, redis: Redis | null): Promise<Response> {
  if (!redis) return json({ error: 'not-configured' }, 503);
  const denied = await authorize(request, redis);
  if (denied) return denied;
  const since = new URL(request.url).searchParams.get('since');
  if (since !== null) {
    const version = Number((await redis(['GET', KEYS.version])) ?? 0);
    if (version === Number(since)) return json({ version, unchanged: true });
  }
  return json(await readState(redis));
}

export async function handlePut(request: Request, redis: Redis | null): Promise<Response> {
  if (!redis) return json({ error: 'not-configured' }, 503);
  const denied = await authorize(request, redis);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { baseVersion?: unknown; data?: unknown; savedBy?: unknown } | null;
  if (!body || typeof body.baseVersion !== 'number' || typeof body.data !== 'string') return json({ error: 'bad-request' }, 400);
  if (body.data.length > MAX_STATE_BYTES) return json({ error: 'too-large' }, 413);
  const meta: Meta = { savedBy: typeof body.savedBy === 'string' ? body.savedBy.slice(0, 20) : undefined, savedAt: new Date().toISOString() };
  const result = Number(
    await redis(['EVAL', SAVE_SCRIPT, 4, KEYS.version, KEYS.state, KEYS.meta, KEYS.previous, body.baseVersion, body.data, JSON.stringify(meta)]),
  );
  if (result === -1) return json({ error: 'conflict', ...(await readState(redis)) }, 409);
  return json({ version: result, meta });
}

export function OPTIONS(): Response {
  return preflight();
}

/** Details stay in the server log – the response never reveals internals. */
function serverError(error: unknown): Response {
  console.error('state API failed', error);
  return json({ error: 'server' }, 500);
}

export function GET(request: Request): Promise<Response> {
  return handleGet(request, connectRedis()).catch(serverError);
}

export function PUT(request: Request): Promise<Response> {
  return handlePut(request, connectRedis()).catch(serverError);
}
