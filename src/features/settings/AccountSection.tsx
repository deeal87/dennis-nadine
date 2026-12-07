import { LogOut, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { useSettings } from '@/hooks/useStore';
import { COUPLE } from '@/data/seed/initialData';
import { relativeTime } from '@/lib/date';
import { cn } from '@/lib/cn';
import { syncNow } from '@/features/sync/engine';
import { signOut, switchPerson } from '@/features/sync/session';
import { describeSync } from '@/features/sync/SyncChip';
import { useSyncStatus } from '@/features/sync/status';
import type { Person } from '@/types/models';

const PEOPLE: Person[] = ['dennis', 'nadine'];

/** Who is using this device + live status of the shared state. */
export function AccountSection() {
  const { userName } = useSettings();
  const status = useSyncStatus();
  const confirm = useConfirm();
  const look = describeSync(status);
  const savedBy = status.lastSavedBy as Person | undefined;

  const logout = async () => {
    const ok = await confirm({
      title: 'Abmelden?',
      message: 'Eure Einträge bleiben auf diesem Gerät. Zum Weitermachen braucht ihr wieder das Passwort.',
      confirmLabel: 'Abmelden',
    });
    if (!ok) return;
    await signOut();
    location.reload();
  };

  return (
    <section id="konto" className="card flex scroll-mt-24 flex-col gap-4 p-5 sm:p-6 lg:col-span-2" aria-labelledby="account-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="account-title" className="text-xl font-semibold">
            💞 Gemeinsam bearbeiten
          </h2>
          <p className="text-sm text-muted">Alles, was ihr eintragt, landet automatisch bei euch beiden – kein Speichern-Knopf nötig.</p>
        </div>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-sm font-extrabold', look.tone)} role="status">
          <look.icon className={cn('size-4', look.spin && 'animate-spin')} aria-hidden />
          {look.label}
        </span>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">Auf diesem Gerät ist angemeldet:</legend>
        <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
          {PEOPLE.map((person) => (
            <button
              key={person}
              type="button"
              aria-pressed={userName === person}
              onClick={() => void switchPerson(person)}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 font-bold transition',
                userName === person ? 'border-rose bg-rose-soft text-rose' : 'border-line bg-surface-2 text-muted hover:border-violet/40',
              )}
            >
              {COUPLE[person].name}
              <span className="text-xs">{COUPLE[person].nickname}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <p className="text-sm text-muted">
        {status.lastSyncedAt ? `Zuletzt abgeglichen ${relativeTime(status.lastSyncedAt)}` : 'Noch nicht abgeglichen'}
        {savedBy && COUPLE[savedBy] && ` · letzte Änderung von ${COUPLE[savedBy].name}`}
      </p>

      {status.phase === 'not-configured' && (
        <p className="rounded-2xl bg-surface-2 p-3 text-sm">
          Der gemeinsame Speicher ist noch nicht eingerichtet. Einmalig in Vercel: <strong>Storage → Upstash Redis</strong> (kostenlos) mit diesem
          Projekt verbinden und neu deployen. Bis dahin bleibt alles auf diesem Gerät.
        </p>
      )}
      {status.message && status.phase !== 'not-configured' && status.phase !== 'synced' && <p className="text-sm font-bold text-danger">{status.message}</p>}

      <div className="flex flex-wrap gap-2">
        <Button variant="soft" size="sm" onClick={() => void syncNow()} disabled={status.phase === 'syncing'}>
          <RefreshCw className={cn('size-4', status.phase === 'syncing' && 'animate-spin')} aria-hidden /> Jetzt abgleichen
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void logout()}>
          <LogOut className="size-4" aria-hidden /> Abmelden
        </Button>
      </div>
    </section>
  );
}
