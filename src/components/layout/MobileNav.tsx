import { useState } from 'react';
import { NavLink } from 'react-router';
import { Ellipsis, Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { IconButton } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Logo } from './Logo';
import { ThemeSwitcher } from './ThemeSwitcher';
import { MOBILE_MORE, MOBILE_PRIMARY } from './navigation';
import { SyncChip } from '@/features/sync/SyncChip';

export function MobileTopBar({ onSearch }: { onSearch: () => void }) {
  return (
    <header className="glass sticky top-0 z-30 flex items-center justify-between gap-2 border-x-0 border-t-0 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden">
      <Logo />
      <div className="flex items-center gap-1">
        <SyncChip compact />
        <IconButton icon={Search} label="Suchen" onClick={onSearch} />
      </div>
    </header>
  );
}

const tabClass = (active: boolean) =>
  cn(
    'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition',
    active ? 'text-ink' : 'text-muted',
  );

export function BottomNav() {
  const [moreOpen, setMoreOpen] = useState(false);
  return (
    <>
      <nav
        aria-label="Hauptnavigation"
        className="glass fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0 px-2 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {MOBILE_PRIMARY.map((item) => (
            <li key={item.to} className="flex flex-1">
              <NavLink to={item.to} end={item.to === '/'} className={({ isActive }) => tabClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <item.icon className="size-[22px]" strokeWidth={isActive ? 2.1 : 1.7} aria-hidden />
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li className="flex flex-1">
            <button type="button" className={tabClass(moreOpen)} onClick={() => setMoreOpen(true)} aria-haspopup="dialog">
              <Ellipsis className="size-[22px]" strokeWidth={1.7} aria-hidden />
              Mehr
            </button>
          </li>
        </ul>
      </nav>
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Mehr">
        <ul className="-mx-2 flex flex-col">
          {MOBILE_MORE.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-12 items-center gap-3 rounded-lg px-2 text-[15px] font-medium transition',
                    isActive ? 'bg-surface-2 text-ink' : 'text-ink hover:bg-surface-2',
                  )
                }
              >
                <item.icon className="size-5 text-muted" strokeWidth={1.75} aria-hidden />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className="text-sm font-medium">Farbschema</span>
          <ThemeSwitcher />
        </div>
      </Modal>
    </>
  );
}
