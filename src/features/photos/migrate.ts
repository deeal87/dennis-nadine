/**
 * Moves photos that are still stored inline (data: URLs from before shared
 * photos existed) into the shared photo storage. Keeps the shared state small
 * and makes those photos visible on every device.
 */
import { getAll, putMany, SYNCED_STORES } from '@/data/database';
import { isDataImage } from '@/lib/image';
import { nowIso } from '@/lib/date';
import { addPhoto, canSharePhotos } from './photos';

/** Single image fields across all collections. */
const IMAGE_FIELDS = ['coverUrl', 'imageUrl', 'photoUrl'] as const;
/** Image lists (memory galleries). */
const IMAGE_LISTS = ['images'] as const;

type AnyRecord = Record<string, unknown> & { updatedAt?: string };

async function toRef(value: string): Promise<string> {
  return addPhoto(await (await fetch(value)).blob());
}

async function migrateRecord(record: AnyRecord): Promise<boolean> {
  let changed = false;
  for (const field of IMAGE_FIELDS) {
    const value = record[field];
    if (typeof value === 'string' && isDataImage(value)) {
      record[field] = await toRef(value);
      changed = true;
    }
  }
  for (const field of IMAGE_LISTS) {
    const list = record[field];
    if (Array.isArray(list) && list.some((v) => typeof v === 'string' && isDataImage(v))) {
      record[field] = await Promise.all(list.map((v) => (typeof v === 'string' && isDataImage(v) ? toRef(v) : v)));
      changed = true;
    }
  }
  return changed;
}

let done = false;

/** Runs once per app start; returns how many entries were moved. */
export async function migrateInlinePhotos(): Promise<number> {
  if (done || !(await canSharePhotos())) return 0;
  done = true;
  let moved = 0;
  for (const store of SYNCED_STORES) {
    const records = (await getAll(store)) as unknown as AnyRecord[];
    const changed: AnyRecord[] = [];
    for (const record of records) {
      if (await migrateRecord(record).catch(() => false)) changed.push({ ...record, updatedAt: nowIso() });
    }
    if (changed.length) {
      await putMany(store, changed as never[]);
      moved += changed.length;
    }
  }
  return moved;
}
