import { useEffect } from 'react';
import { startSyncEngine } from './engine';

/** Keeps automatic sharing running while the app is open. */
export function useSyncEngine(): void {
  useEffect(() => startSyncEngine(), []);
}
