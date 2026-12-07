import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router';
import { ensureSeeded } from '@/data/seed/seed';
import { ToastProvider } from '@/components/ui/Toast';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';
import { EasterEggProvider } from '@/components/animations/EasterEggs';
import { useApplyTheme } from '@/hooks/useTheme';
import { AppRoutes } from './routes';
import { StartupScreen } from './StartupScreen';
import { LockScreen } from '@/features/lock/LockScreen';
import { hasAccess } from '@/features/lock/access';
import { settingsRepository } from '@/data/repositories';
import { setCurrentUser } from '@/data/currentUser';
import { isSignedIn, signIn } from '@/features/sync/session';
import { useSyncEngine } from '@/features/sync/useSyncEngine';
import type { Person } from '@/types/models';

/** Router basename follows Vite's base (e.g. "/Steam-game1/" on GitHub Pages). */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

type Boot =
  | { state: 'loading' }
  | { state: 'locked'; notice?: string; person?: Person }
  | { state: 'ready' }
  | { state: 'failed'; message: string };

/**
 * Boot: open the database, then check the login. A device is ready when the
 * password was entered and the sharing keys + person are known; older
 * devices (password only) log in once more.
 */
async function boot(): Promise<Boot> {
  await ensureSeeded();
  const settings = await settingsRepository.get();
  if (hasAccess() && isSignedIn(settings)) {
    setCurrentUser(settings.userName);
    return { state: 'ready' };
  }
  const notice = hasAccess() ? 'Einmal neu anmelden – danach speichert alles automatisch für euch beide.' : undefined;
  return { state: 'locked', notice, person: settings.userName };
}

/** Runs inside the unlocked app only. */
function SyncEngine() {
  useSyncEngine();
  return null;
}

export function App() {
  const [state, setState] = useState<Boot>({ state: 'loading' });
  useApplyTheme();

  useEffect(() => {
    boot().then(setState, (error: unknown) => setState({ state: 'failed', message: error instanceof Error ? error.message : String(error) }));
  }, []);

  if (state.state === 'locked') {
    return (
      <LockScreen
        notice={state.notice}
        defaultPerson={state.person}
        onUnlock={async (password, person) => {
          await signIn(password, person);
          setState({ state: 'ready' });
        }}
      />
    );
  }
  if (state.state !== 'ready') return <StartupScreen error={state.state === 'failed' ? state.message : undefined} />;

  return (
    <BrowserRouter basename={basename}>
      <ToastProvider>
        <ConfirmProvider>
          <EasterEggProvider>
            <SyncEngine />
            <AppRoutes />
          </EasterEggProvider>
        </ConfirmProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
