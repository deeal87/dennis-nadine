import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/** Shown while the local database opens – or if it cannot be opened at all. */
export function StartupScreen({ error }: { error?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-11 place-items-center rounded-xl bg-ink text-bg" aria-hidden>
          <Heart className={error ? 'size-5' : 'size-5 fill-current animate-pulse'} />
        </span>
        <h1 className="mt-5 text-2xl font-semibold">Dennis & Nadine</h1>
        {error ? (
          <>
            <p className="mt-3 text-muted">
              Unser lokaler Speicher konnte nicht geöffnet werden. Im privaten Modus mancher Browser ist IndexedDB gesperrt – bitte in einem
              normalen Fenster öffnen.
            </p>
            <p className="mt-2 text-xs text-muted">Details: {error}</p>
            <Button className="mt-5" onClick={() => window.location.reload()}>
              Nochmal versuchen
            </Button>
          </>
        ) : (
          <p className="mt-2 text-muted" role="status">
            Wird geladen …
          </p>
        )}
      </div>
    </div>
  );
}
