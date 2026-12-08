import { beforeEach, describe, expect, it } from 'vitest';
import { freshDatabase } from '@/test/db';
import { getAll } from '@/data/database';
import { funkoRepository } from '@/data/repositories';
import { importShelfFunkos, shelfId } from './shelfImport';
import { SHELF_FUNKOS } from './shelfFunkos';

describe('shelf Funko import', () => {
  beforeEach(freshDatabase);

  it('has unique, stable ids', () => {
    const ids = SHELF_FUNKOS.map((f) => shelfId(f.name));
    expect(new Set(ids).size).toBe(ids.length);
    expect(shelfId("Ymir's Titan")).toBe('shelf-funko-ymir-s-titan');
  });

  it('adds every figure once, skips names you already have and stays deleted', async () => {
    await funkoRepository.create({ name: 'Pain', status: 'owned', favorite: true });
    const added = await importShelfFunkos();
    expect(added).toBe(SHELF_FUNKOS.length - 1);
    const all = await getAll('funkos');
    expect(all.filter((f) => f.name === 'Pain')).toHaveLength(1);
    expect(all.find((f) => f.name === 'Valak')?.notes).toMatch(/bitte prüfen/);
    expect(all.every((f) => f.status === 'owned')).toBe(true);

    // Deleting one and importing again (e.g. a new device) brings nothing back.
    await funkoRepository.remove(shelfId('Valak'));
    expect(await importShelfFunkos()).toBe(0);
    expect((await getAll('funkos')).some((f) => f.name === 'Valak')).toBe(false);
  });
});
