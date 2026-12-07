import { NavLink } from 'react-router';
import { Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Logo } from './Logo';
import { ThemeSwitcher } from './ThemeSwitcher';
import { NAV_GROUPS, NAV_SETTINGS, type NavItem } from './navigation';
import { SyncChip } from '@/features/sync/SyncChip';

export function NavEntry({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group flex min-h-9 items-center gap-3 rounded-lg px-2.5 text-[14px] font-medium transition',
          isActive ? 'bg-surface-2 text-ink' : 'text-muted hover:bg-surface-2/70 hover:text-ink',
        )
      }
    >
      <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
      {item.label}
    </NavLink>
  );
}

export function Sidebar({ onSearch }: { onSearch: () => void }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-5 border-r border-line bg-bg px-3 py-5 lg:flex">
      <div className="px-2">
        <Logo />
      </div>
      <button
        type="button"
        onClick={onSearch}
        className="mx-0.5 flex min-h-9 items-center gap-2.5 rounded-lg border border-line bg-surface px-2.5 text-muted transition hover:border-ink/25 hover:text-ink"
      >
        <Search className="size-4" aria-hidden />
        <span className="flex-1 text-left text-[13px]">Suchen …</span>
        <kbd className="rounded border border-line px-1.5 text-[11px] text-muted">Strg K</kbd>
      </button>
      <nav aria-label="Hauptnavigation" className="-mx-1 flex-1 overflow-y-auto px-1">
        {NAV_GROUPS.map((group, index) => (
          <div key={index} className="mb-5">
            {group.label && <p className="mb-1.5 px-2.5 text-xs font-medium text-muted/80">{group.label}</p>}
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavEntry item={item} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <NavEntry item={NAV_SETTINGS} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SyncChip />
          <ThemeSwitcher />
        </div>
      </div>
    </aside>
  );
}
