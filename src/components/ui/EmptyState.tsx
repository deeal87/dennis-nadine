import type { ReactNode } from 'react';

interface EmptyStateProps {
  emoji: string;
  title: string;
  text?: string;
  action?: ReactNode;
}

export function EmptyState({ emoji, title, text, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-6 py-14 text-center animate-fade-up">
      <span className="mb-2 grid size-12 place-items-center rounded-xl bg-surface-2 text-xl grayscale-[.35]" aria-hidden>
        {emoji}
      </span>
      <h3 className="text-lg font-semibold">{title}</h3>
      {text && <p className="max-w-sm text-[15px] text-muted">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
