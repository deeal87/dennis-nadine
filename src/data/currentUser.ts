/** The person using this device, chosen at login; stamped onto every change. */
import type { Person } from '@/types/models';

let current: Person | undefined;

export function setCurrentUser(person: Person | undefined): void {
  current = person;
}

export function getCurrentUser(): Person | undefined {
  return current;
}
