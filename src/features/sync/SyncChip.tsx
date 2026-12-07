import { Cloud, CloudAlert, CloudCheck, CloudOff, LoaderCircle, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';
import { cn } from '@/lib/cn';
import { PATHS } from '@/app/paths';
import { useSyncStatus, type SyncStatus } from './status';

interface ChipLook {
  icon: LucideIcon;
  label: string;
  tone: string;
  spin?: boolean;
}

export function describeSync({ phase, pending }: SyncStatus): ChipLook {
  if (phase === 'syncing') return { icon: LoaderCircle, label: 'Speichert …', tone: 'text-violet', spin: true };
  if (phase === 'offline') return { icon: CloudOff, label: pending ? 'Offline – wird nachgeholt' : 'Offline', tone: 'text-muted' };
  if (phase === 'not-configured') return { icon: CloudAlert, label: 'Nur auf diesem Gerät', tone: 'text-muted' };
  if (phase === 'signed-out' || phase === 'error') return { icon: CloudAlert, label: phase === 'error' ? 'Sync-Problem' : 'Bitte anmelden', tone: 'text-danger' };
  if (pending) return { icon: Cloud, label: 'Gleich gespeichert', tone: 'text-muted' };
  if (phase === 'synced') return { icon: CloudCheck, label: 'Gespeichert', tone: 'text-mint' };
  return { icon: Cloud, label: 'Verbindet …', tone: 'text-muted' };
}

/** Small live status pill – links to the account settings. */
export function SyncChip({ compact = false }: { compact?: boolean }) {
  const status = useSyncStatus();
  const { icon: Icon, label, tone, spin } = describeSync(status);
  return (
    <NavLink
      to={`${PATHS.settings}#konto`}
      title={status.message ?? label}
      aria-label={`Synchronisierung: ${label}`}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-xs font-extrabold transition hover:border-violet/40',
        tone,
        compact && 'px-2.5',
      )}
    >
      <Icon className={cn('size-4', spin && 'animate-spin')} aria-hidden />
      <span className={cn(compact && 'sr-only sm:not-sr-only')}>{label}</span>
    </NavLink>
  );
}
