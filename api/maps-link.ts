/**
 * GET /api/maps-link?url=<short Google Maps link> → { url: <expanded link> }
 *
 * Browsers can't follow maps.app.goo.gl redirects (CORS), so the server does
 * it – only for Google Maps hosts, at most a few hops, nothing is stored.
 */
import { authorize, connectRedis, json, preflight, type Redis } from './_lib.js';

const ALLOWED = /^(maps\.app\.goo\.gl|goo\.gl|(www\.|maps\.)?google\.[a-z.]+|consent\.google\.[a-z.]+)$/;
const MAX_HOPS = 4;

export function isAllowedMapsHost(url: URL): boolean {
  return url.protocol === 'https:' && ALLOWED.test(url.hostname);
}

export async function expandMapsLink(start: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  let current: URL;
  try {
    current = new URL(start);
  } catch {
    return null;
  }
  if (!isAllowedMapsHost(current)) return null;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    const response = await fetchImpl(current, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; dennis-nadine)' } });
    const location = response.headers.get('location');
    if (!location || response.status < 300 || response.status >= 400) return current.href;
    const next = new URL(location, current);
    // Consent pages carry the real target in ?continue=
    const target = next.hostname.startsWith('consent.') ? next.searchParams.get('continue') : null;
    current = target ? new URL(target) : next;
    if (!isAllowedMapsHost(current)) return null;
  }
  return current.href;
}

export async function handleMapsLink(request: Request, redis: Redis | null): Promise<Response> {
  if (!redis) return json({ error: 'not-configured' }, 503);
  const denied = await authorize(request, redis);
  if (denied) return denied;
  const url = new URL(request.url).searchParams.get('url');
  if (!url) return json({ error: 'bad-request' }, 400);
  const expanded = await expandMapsLink(url).catch(() => null);
  return expanded ? json({ url: expanded }) : json({ error: 'not-found' }, 404);
}

export function OPTIONS(): Response {
  return preflight();
}

export function GET(request: Request): Promise<Response> {
  return handleMapsLink(request, connectRedis()).catch((error: unknown) => {
    console.error('maps-link failed', error);
    return json({ error: 'server' }, 500);
  });
}
