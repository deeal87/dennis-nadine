/**
 * One-time takeover of the state saved with the earlier "GitHub speichern"
 * (encrypted file on the sync-data branch). Runs at login on devices that
 * have never used the new automatic sharing.
 */
import { analyzeBackup } from '@/data/backup/backup';
import { applyGuarded, SYNCED_STORES, type GuardedDelete, type GuardedPut } from '@/data/database';
import { isSyncFile, unlockSyncFile } from './crypto';
import { collectLocal } from './engine';
import { changesToApply, emptyPayload, hasOwnData, mergePayloads, type SyncPayload, type SyncStores } from './merge';

const LEGACY_URL = 'https://api.github.com/repos/deeal87/dennis-nadine/contents/dennis-nadine.sync.json?ref=sync-data';

export async function fetchLegacyPayload(password: string, fetchImpl: typeof fetch = fetch): Promise<SyncPayload | null> {
  try {
    const response = await fetchImpl(LEGACY_URL, { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' });
    if (!response.ok) return null;
    const file: unknown = await response.json();
    if (!isSyncFile(file)) return null;
    const opened = await unlockSyncFile(file, password);
    if (!opened) return null;
    const analysis = analyzeBackup(opened.plaintext);
    if (!analysis.valid) return null;
    return { format: 2, stores: Object.fromEntries(SYNCED_STORES.map((s) => [s, analysis.data[s]])) as unknown as SyncStores, deletions: [] };
  } catch {
    return null;
  }
}

/** Merges the old saved state into this device (as local changes, so it gets shared). */
export async function importLegacyState(password: string): Promise<boolean> {
  const incoming = await fetchLegacyPayload(password);
  if (!incoming) return false;
  const local = await collectLocal();
  const merged = hasOwnData(local) ? mergePayloads(local, incoming) : mergePayloads(emptyPayload(), incoming);
  const { puts, deletes } = changesToApply(local, merged);
  await applyGuarded(puts as GuardedPut[], deletes as GuardedDelete[]);
  return true;
}
