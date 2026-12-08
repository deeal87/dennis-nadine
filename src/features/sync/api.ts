/** Client for the shared-state API (Vercel function in /api/state). */

/**
 * Same origin on Vercel; the GitHub Pages copy talks to the Vercel deployment.
 * VITE_API_BASE overrides it.
 */
export const API_BASE: string =
  import.meta.env.VITE_API_BASE ?? (typeof location !== 'undefined' && location.hostname.endsWith('github.io') ? 'https://wearestrongtogether.xyz' : '');

export type ApiErrorKind = 'not-configured' | 'unauthorized' | 'too-many' | 'too-large' | 'offline' | 'server';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    message: string,
  ) {
    super(message);
  }
}

const MESSAGES: Record<ApiErrorKind, string> = {
  'not-configured': 'Der gemeinsame Speicher ist noch nicht eingerichtet.',
  unauthorized: 'Die Anmeldung ist nicht mehr gültig – bitte neu anmelden.',
  'too-many': 'Zu viele falsche Versuche – bitte in ein paar Minuten nochmal.',
  'too-large': 'Eure Daten sind zu groß zum Speichern (vermutlich viele große Fotos).',
  offline: 'Gerade keine Verbindung – Änderungen werden nachgeholt.',
  server: 'Der Server hat einen Fehler gemeldet. Gleich nochmal versuchen.',
};

export interface RemoteState {
  version: number;
  data: string | null;
  meta: { savedBy?: string; savedAt?: string };
}

const TIMEOUT_MS = 15_000;

interface CallOptions {
  contentType?: string;
  /** Statuses returned to the caller instead of being turned into an error. */
  pass?: number[];
}

async function call(path: string, apiKey: string, init: RequestInit = {}, { contentType = 'application/json', pass = [409] }: CallOptions = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...init,
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'X-DN-Key': apiKey, ...(init.body ? { 'Content-Type': contentType } : {}) },
    });
    if (response.ok || pass.includes(response.status)) return response;
    const kind: ApiErrorKind =
      response.status === 503 || response.status === 404 ? 'not-configured' : response.status === 401 ? 'unauthorized' : response.status === 429 ? 'too-many' : response.status === 413 ? 'too-large' : 'server';
    throw new ApiError(kind, MESSAGES[kind]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError('offline', MESSAGES.offline);
  } finally {
    clearTimeout(timer);
  }
}

/** The saved state, or `unchanged` when the server still has version `since`. */
export async function fetchState(apiKey: string, since?: number): Promise<RemoteState | { unchanged: true; version: number }> {
  const response = await call(`/api/state${since === undefined ? '' : `?since=${since}`}`, apiKey);
  const body = (await response.json().catch(() => null)) as (RemoteState & { unchanged?: boolean }) | null;
  if (!body || typeof body.version !== 'number') throw new ApiError('not-configured', MESSAGES['not-configured']);
  return body.unchanged ? { unchanged: true, version: body.version } : { version: body.version, data: body.data ?? null, meta: body.meta ?? {} };
}

export async function saveState(
  apiKey: string,
  baseVersion: number,
  data: string,
  savedBy?: string,
): Promise<{ saved: true; version: number } | { saved: false; remote: RemoteState }> {
  const response = await call('/api/state', apiKey, { method: 'PUT', body: JSON.stringify({ baseVersion, data, savedBy }) });
  const body = (await response.json()) as RemoteState & { version: number };
  if (response.status === 409) return { saved: false, remote: { version: body.version, data: body.data ?? null, meta: body.meta ?? {} } };
  return { saved: true, version: body.version };
}

/** Encrypted photo bytes, or null when the server doesn't have this photo. */
export async function getPhoto(apiKey: string, id: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const response = await call(`/api/photo?id=${id}`, apiKey, {}, { pass: [404] });
  if (response.status === 404) return null;
  return new Uint8Array(await response.arrayBuffer());
}

export async function putPhoto(apiKey: string, id: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
  await call(`/api/photo?id=${id}`, apiKey, { method: 'PUT', body: bytes }, { contentType: 'application/octet-stream' });
}

/** Expands a short Google Maps share link on the server (browsers can't, CORS). */
export async function expandMapsLink(apiKey: string, url: string): Promise<string | null> {
  const response = await call(`/api/maps-link?url=${encodeURIComponent(url)}`, apiKey, {}, { pass: [404] });
  if (response.status === 404) return null;
  return ((await response.json()) as { url?: string }).url ?? null;
}
