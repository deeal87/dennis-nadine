/**
 * One-time import of the Funkos recognised from our shelf photos. Ids are
 * derived from the name, so two devices importing at the same time produce the
 * same entries (no duplicates), and anything deleted later stays deleted.
 */
import { getAll, putMany } from '@/data/database';
import { getCurrentUser } from '@/data/currentUser';
import { normalizeText } from '@/lib/text';
import { nowIso } from '@/lib/date';
import type { Funko } from '@/types/models';
import { SHELF_FUNKOS } from './shelfFunkos';

const PREFIX = 'shelf-funko-';
const DONE_KEY = 'dn-shelf-import-v1';
const CHECK_NOTE = 'Aus unseren Regal-Fotos erkannt – Name bitte prüfen.';

export const shelfId = (name: string) => PREFIX + normalizeText(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function done(): boolean {
  try {
    return localStorage.getItem(DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function markDone(): void {
  try {
    localStorage.setItem(DONE_KEY, '1');
  } catch {
    // Without storage the id checks below still prevent duplicates.
  }
}

/** Adds the shelf Funkos that aren't there yet; returns how many were added. */
export async function importShelfFunkos(): Promise<number> {
  if (done()) return 0;
  const [existing, deletions] = await Promise.all([getAll('funkos'), getAll('deletions')]);
  // Already imported (here or on the other device) – nothing to do.
  if (existing.some((f) => f.id.startsWith(PREFIX)) || deletions.some((d) => d.entityId.startsWith(PREFIX))) {
    markDone();
    return 0;
  }
  const names = new Set(existing.map((f) => normalizeText(f.name)));
  const time = nowIso();
  const added: Funko[] = SHELF_FUNKOS.filter((f) => !names.has(normalizeText(f.name))).map((f) => ({
    id: shelfId(f.name),
    name: f.name,
    series: f.series,
    number: f.number,
    status: 'owned',
    favorite: false,
    notes: f.check ? CHECK_NOTE : undefined,
    createdAt: time,
    updatedAt: time,
    updatedBy: getCurrentUser(),
  }));
  if (added.length) await putMany('funkos', added);
  markDone();
  return added.length;
}
