/** Sync status shown in the header and the settings. */
import { useSyncExternalStore } from 'react';
import type { ApiErrorKind } from './api';

export type SyncPhase = 'idle' | 'syncing' | 'synced' | 'offline' | 'not-configured' | 'signed-out' | 'error';

export interface SyncStatus {
  phase: SyncPhase;
  /** Local changes that are not on the server yet. */
  pending: boolean;
  lastSyncedAt?: string;
  lastSavedBy?: string;
  message?: string;
}

const PENDING_KEY = 'dn-sync-pending';
const listeners = new Set<() => void>();

function readPending(): boolean {
  try {
    return localStorage.getItem(PENDING_KEY) === '1';
  } catch {
    return false;
  }
}

let status: SyncStatus = { phase: 'idle', pending: readPending() };

export function getSyncStatus(): SyncStatus {
  return status;
}

export function setSyncStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  if ('pending' in patch) {
    try {
      if (patch.pending) localStorage.setItem(PENDING_KEY, '1');
      else localStorage.removeItem(PENDING_KEY);
    } catch {
      // Storage unavailable – the flag still works for this session.
    }
  }
  listeners.forEach((listener) => listener());
}

export function phaseForError(kind: ApiErrorKind): SyncPhase {
  return kind === 'offline' ? 'offline' : kind === 'not-configured' ? 'not-configured' : kind === 'unauthorized' ? 'signed-out' : 'error';
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, getSyncStatus);
}
