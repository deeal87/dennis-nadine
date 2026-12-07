import type { ReactNode } from 'react';

interface PageHeaderProps {
  emoji: string;
  /** Small Japanese word above the title – a quiet anime touch. */
  kicker?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

/** Page title block. `emoji` is accepted for compatibility but no longer shown. */
export function PageHeader({ kicker, title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kicker && (
          <p className="mb-2 text-[13px] font-medium tracking-[0.08em] text-rose" lang="ja">
            {kicker}
          </p>
        )}
        <h1 className="text-[2rem] font-semibold sm:text-[2.5rem]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
