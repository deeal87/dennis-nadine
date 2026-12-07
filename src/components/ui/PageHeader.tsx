import type { ReactNode } from 'react';

interface PageHeaderProps {
  emoji: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

/** Page title block. `emoji` is accepted for compatibility but no longer shown. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[2rem] font-semibold sm:text-[2.5rem]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
