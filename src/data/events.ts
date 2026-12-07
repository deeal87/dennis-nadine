/**
 * Change notifications for stores. Listeners are informed after every write,
 * both within this tab and (via BroadcastChannel) in other open tabs.
 * Local data changes are also reported to the sync engine, except for writes
 * that come from syncing itself.
 */
import type { StoreName } from './database';

type Listener = () => void;

const listeners = new Map<StoreName, Set<Listener>>();
const changeListeners = new Set<(store: StoreName) => void>();
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('dennis-nadine-data');
let untracked = 0;

function emit(store: StoreName): void {
  listeners.get(store)?.forEach((listener) => listener());
}

channel?.addEventListener('message', (event: MessageEvent<StoreName>) => emit(event.data));

export function notifyChange(store: StoreName): void {
  // Settings are per device; everything else is shared state.
  if (store !== 'settings' && untracked === 0) changeListeners.forEach((listener) => listener(store));
  emit(store);
  channel?.postMessage(store);
}

export function subscribeToStore(store: StoreName, listener: Listener): () => void {
  let set = listeners.get(store);
  if (!set) {
    set = new Set();
    listeners.set(store, set);
  }
  set.add(listener);
  return () => set.delete(listener);
}

/** Called after every local change to shared data. */
export function onLocalChange(listener: (store: StoreName) => void): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

/** Runs writes (e.g. applying the other device's changes) without reporting them as local changes. */
export async function withoutChangeTracking<T>(run: () => Promise<T>): Promise<T> {
  untracked++;
  try {
    return await run();
  } finally {
    untracked--;
  }
}
