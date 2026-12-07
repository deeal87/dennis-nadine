import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { SearchDialog } from '@/features/search/SearchDialog';
import { ErrorBoundary } from './ErrorBoundary';
import { BottomNav, MobileTopBar } from './MobileNav';
import { PageSkeleton } from './PageSkeleton';
import { Sidebar } from './Sidebar';
import { useUpdateCheck } from '@/hooks/useUpdateCheck';

export function AppShell() {
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);
  useUpdateCheck();

  // Ctrl/Cmd + K opens the global search from anywhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[80] -translate-y-24 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-bg transition focus:translate-y-0"
      >
        Zum Inhalt springen
      </a>
      <Sidebar onSearch={() => setSearchOpen(true)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar onSearch={() => setSearchOpen(true)} />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-32 pt-8 outline-none sm:px-6 lg:px-12 lg:pb-16 lg:pt-12">
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<PageSkeleton />}>
              <div key={location.pathname} className="animate-fade-up">
                <Outlet />
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <BottomNav />
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
