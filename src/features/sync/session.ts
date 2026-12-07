/**
 * Login = site password + "who are you". Everything the device needs for
 * sharing is derived from the password once and kept locally.
 */
import { settingsRepository } from '@/data/repositories';
import { setCurrentUser } from '@/data/currentUser';
import { lock } from '@/features/lock/access';
import type { Person, Settings } from '@/types/models';
import { deriveApiKey, deriveStateKey } from './keys';
import { importLegacyState } from './legacy';
import { setSyncStatus } from './status';

export function isSignedIn(settings: Settings): boolean {
  return !!settings.apiKey && !!settings.syncKey && !!settings.userName;
}

export async function signIn(password: string, person: Person): Promise<void> {
  const [apiKey, syncKey] = await Promise.all([deriveApiKey(password), deriveStateKey(password)]);
  const settings = await settingsRepository.update({ apiKey, syncKey, userName: person });
  setCurrentUser(person);
  // Devices that never shared before take over the state saved with the old "GitHub speichern".
  if (settings.syncVersion === undefined) await importLegacyState(password);
}

/** Switching the person keeps the keys – no password needed. */
export async function switchPerson(person: Person): Promise<void> {
  await settingsRepository.update({ userName: person });
  setCurrentUser(person);
}

export async function signOut(): Promise<void> {
  lock();
  await settingsRepository.update({ apiKey: undefined, syncKey: undefined, userName: undefined });
  setCurrentUser(undefined);
  setSyncStatus({ phase: 'signed-out' });
}
