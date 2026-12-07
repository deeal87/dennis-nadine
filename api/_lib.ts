/**
 * Shared helpers for the API functions (files starting with "_" are not
 * deployed as endpoints). Storage is Upstash Redis via its REST API, which
 * Vercel's marketplace integration connects with KV_REST_API_URL/TOKEN.
 */
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * sha256 of the API key. The key itself is PBKDF2(site password, "dennis-nadine|api",
 * 100 000 rounds) and only exists on logged-in devices. DN_API_KEY_SHA256 overrides it.
 */
const DEFAULT_API_KEY_SHA256 = '079f28b57aa9933f0df6436f22a42d06929d30a43a2cf099f5da8bfe644f9ac1';
const expectedKeySha = () => process.env.DN_API_KEY_SHA256 || DEFAULT_API_KEY_SHA256;

export const KEYS = {
  version: 'dn:version',
  state: 'dn:state',
  meta: 'dn:meta',
  previous: 'dn:state:previous',
  failures: (client: string) => `dn:fail:${client}`,
  photo: (id: string) => `dn:photo:${id}`,
} as const;

/** Maximum encrypted state size (Vercel functions accept ~4.5 MB bodies). */
export const MAX_STATE_BYTES = 4_000_000;
const MAX_FAILED_LOGINS = 20;
const FAILURE_WINDOW_S = 600;

export type RedisCommand = Array<string | number>;
export type Redis = (command: RedisCommand) => Promise<unknown>;

/** Redis over REST, or null when no database is connected yet. */
export function connectRedis(env: NodeJS.ProcessEnv = process.env, fetchImpl: typeof fetch = fetch): Redis | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return async (command) => {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });
    const body = (await response.json()) as { result?: unknown; error?: string };
    if (!response.ok || body.error) throw new Error(body.error ?? `Redis ${response.status}`);
    return body.result;
  };
}

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-DN-Key',
  'Access-Control-Max-Age': '600',
};

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

export function isValidKey(key: string | null, expectedSha = expectedKeySha()): boolean {
  if (!key || !/^[0-9a-f]{64}$/.test(key)) return false;
  return timingSafeEqual(sha256(key), Buffer.from(expectedSha, 'hex'));
}

function clientId(request: Request): string {
  return (request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0]!.trim().slice(0, 64);
}

/**
 * Checks the X-DN-Key header. Repeated wrong keys from one client are slowed
 * down (429) so the password can't be guessed online.
 */
export async function authorize(request: Request, redis: Redis): Promise<Response | null> {
  const failuresKey = KEYS.failures(clientId(request));
  const failures = Number((await redis(['GET', failuresKey])) ?? 0);
  if (failures >= MAX_FAILED_LOGINS) return json({ error: 'too-many-attempts' }, 429);
  if (isValidKey(request.headers.get('x-dn-key'))) return null;
  await redis(['INCR', failuresKey]);
  await redis(['EXPIRE', failuresKey, FAILURE_WINDOW_S]);
  return json({ error: 'unauthorized' }, 401);
}

/** Atomic compare-and-set: writes only if the stored version still equals the base version. */
export const SAVE_SCRIPT = `
local current = tonumber(redis.call('GET', KEYS[1]) or '0')
if current ~= tonumber(ARGV[1]) then return -1 end
local old = redis.call('GET', KEYS[2])
if old then redis.call('SET', KEYS[4], old) end
redis.call('SET', KEYS[2], ARGV[2])
redis.call('SET', KEYS[3], ARGV[3])
return redis.call('INCR', KEYS[1])
`;
