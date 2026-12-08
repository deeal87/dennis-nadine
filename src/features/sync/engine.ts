/**
 * Automatic sharing: every local change is sent to the server shortly after
 * it happens, and changes from the other device are fetched regularly and
 * whenever the app comes back to the foreground. Both copies are merged record
 * by record (merge.ts), so nobody has to press "save" and nothing is lost when
 * both edit at the same time.
 */
import { applyGuarded, readAllStores, SYNCED_STORES, type GuardedDelete, type GuardedPut } from '@/data/database';
import { onLocalChange, withoutChangeTracking } from '@/data/events';
import { settingsRepository } from '@/data/repositories';
import { nowIso } from '@/lib/date';
import { decryptState, encryptState, isSyncFile } from './crypto';
import { STATE_KEY_SALT } from './keys';
import { ApiError, fetchState, saveState } from './api';
import { canonical, changesToApply, emptyPayload, hasOwnData, mergePayloads, type SyncPayload, type SyncStores } from './merge';
import { getSyncStatus, phaseForError, setSyncStatus } from './status';
import { uploadPendingPhotos } from '../photos/photos';
import { migrateInlinePhotos } from '../photos/migrate';
import { importShelfFunkos } from '../collection/shelfImport';

const PUSH_DELAY_MS = 1500;
const POLL_MS = 45_000;
const FOREGROUND_CHECK_MS = 15_000;
const MAX_ATTEMPTS = 4;

let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
let rerun = false;
let localChanges = 0;
let lastRun = 0;

export async function collectLocal(): Promise<SyncPayload> {
  const all = await readAllStores();
  return {
    format: 2,
    stores: Object.fromEntries(SYNCED_STORES.map((store) => [store, all[store]])) as unknown as SyncStores,
    deletions: all.deletions,
  };
}

export async function encodePayload(payload: SyncPayload, key: CryptoKey, version: number): Promise<string> {
  return JSON.stringify(await encryptState(JSON.stringify(payload), key, STATE_KEY_SALT, version));
}

export async function decodePayload(data: string, key: CryptoKey): Promise<SyncPayload> {
  const file: unknown = JSON.parse(data);
  if (!isSyncFile(file)) throw new Error('Unbekanntes Format');
  const payload = JSON.parse(await decryptState(file, key)) as Partial<SyncPayload>;
  if (payload.format !== 2 || !payload.stores || !Array.isArray(payload.deletions)) throw new Error('Unbekanntes Format');
  return { ...emptyPayload(), ...payload, stores: { ...emptyPayload().stores, ...payload.stores } } as SyncPayload;
}

/** Writes merged results locally without reporting them as new local changes. */
export async function applyLocally(local: SyncPayload, merged: SyncPayload): Promise<void> {
  const { puts, deletes } = changesToApply(local, merged);
  await withoutChangeTracking(() => applyGuarded(puts as GuardedPut[], deletes as GuardedDelete[]));
}

/** Photo housekeeping once the server is reachable (never blocks the sync). */
function afterSync(): void {
  if (typeof document === 'undefined') return;
  // After the first successful sync this device knows the shared state, so one-time imports can't duplicate.
  void importShelfFunkos().catch(() => undefined);
  void uploadPendingPhotos().then(() => migrateInlinePhotos()).catch(() => undefined);
}

async function runSync(): Promise<void> {
  const settings = await settingsRepository.get();
  const { apiKey, syncKey } = settings;
  if (!apiKey || !syncKey) return setSyncStatus({ phase: 'signed-out' });
  setSyncStatus({ phase: 'syncing' });
  let known = settings.syncVersion;

  try {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const changesAtStart = localChanges;
      const pending = getSyncStatus().pending;
      const response = await fetchState(apiKey, !pending && known !== undefined ? known : undefined);
      if ('unchanged' in response) {
        setSyncStatus({ phase: 'synced', lastSyncedAt: nowIso(), message: undefined });
        afterSync();
        return;
      }
      const local = await collectLocal();
      const remote = response.data ? await decodePayload(response.data, syncKey) : emptyPayload();
      // A device that only has the starter data simply takes over what is saved.
      const adopt = known === undefined && response.version > 0 && !hasOwnData(local);
      const merged = adopt ? mergePayloads(emptyPayload(), remote) : mergePayloads(local, remote);
      await applyLocally(local, merged);

      let version = response.version;
      let savedBy = response.meta.savedBy;
      if (canonical(merged) !== canonical(remote)) {
        const result = await saveState(apiKey, response.version, await encodePayload(merged, syncKey, response.version + 1), settings.userName);
        if (!result.saved) {
          known = undefined;
          continue; // The other device saved in the meantime: merge again.
        }
        version = result.version;
        savedBy = settings.userName;
      }
      known = version;
      await settingsRepository.update({ syncVersion: version, syncedAt: nowIso() });
      const stillPending = localChanges !== changesAtStart;
      setSyncStatus({ phase: 'synced', pending: stillPending, lastSyncedAt: nowIso(), lastSavedBy: savedBy, message: undefined });
      if (stillPending) schedule(PUSH_DELAY_MS);
      afterSync();
      return;
    }
    setSyncStatus({ phase: 'error', message: 'Gerade wird auf beiden Geräten viel geändert – gleich nochmal.' });
    schedule(PUSH_DELAY_MS * 4);
  } catch (error) {
    if (error instanceof ApiError) setSyncStatus({ phase: phaseForError(error.kind), message: error.message });
    else setSyncStatus({ phase: 'error', message: 'Der gemeinsame Stand konnte nicht gelesen werden.' });
  }
}

/** Runs a sync now (or right after the current one). */
export function syncNow(): Promise<void> {
  if (running) {
    rerun = true;
    return running;
  }
  lastRun = Date.now();
  running = runSync().finally(() => {
    running = null;
    if (rerun) {
      rerun = false;
      void syncNow();
    }
  });
  return running;
}

function schedule(delay: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), delay);
}

/** Marks every local edit as pending and uploads it shortly after. */
export function trackLocalChanges(): () => void {
  return onLocalChange(() => {
    localChanges++;
    setSyncStatus({ pending: true });
    schedule(PUSH_DELAY_MS);
  });
}

/** Starts automatic syncing; returns a cleanup function. */
export function startSyncEngine(): () => void {
  const offChange = trackLocalChanges();
  const visible = () => typeof document === 'undefined' || document.visibilityState === 'visible';
  const onVisible = () => visible() && Date.now() - lastRun > FOREGROUND_CHECK_MS && void syncNow();
  const onOnline = () => void syncNow();
  const poll = setInterval(() => visible() && void syncNow(), POLL_MS);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  void syncNow();
  return () => {
    offChange();
    clearInterval(poll);
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('online', onOnline);
  };
}

/** Test helper. */
export function resetEngineForTests(): void {
  clearTimeout(timer);
  running = null;
  rerun = false;
  localChanges = 0;
}
