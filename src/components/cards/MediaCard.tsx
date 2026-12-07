import type { ReactNode } from 'react';
import { Heart, Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { SmartImage } from '../ui/SmartImage';
import { IconButton } from '../ui/Button';

interface MediaCardProps {
  title: string;
  onOpen: () => void;
  image?: string;
  fallbackEmoji: string;
  aspect?: string;
  /** Overlay badges on the image. */
  badges?: ReactNode;
  /** Top-right overlay on the image (e.g. favourite toggle). */
  corner?: ReactNode;
  /** Bottom edge of the image (e.g. a progress line). */
  overlay?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  muted?: boolean;
  className?: string;
}

/**
 * Base card for all collections. The title is a stretched button that opens
 * the detail view; nested controls sit above it (relative z-10).
 */
export function MediaCard({ title, onOpen, image, fallbackEmoji, aspect, badges, corner, overlay, children, footer, muted, className }: MediaCardProps) {
  return (
    <article
      className={cn(
        'group relative flex h-full flex-col gap-3',
        muted && 'opacity-75',
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-xl bg-surface-2">
        <SmartImage src={image} alt={title} aspect={aspect} fallbackEmoji={fallbackEmoji} className="transition duration-500 ease-out group-hover:scale-[1.02]" />
        {badges && <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">{badges}</div>}
        {corner && <div className="absolute right-2 top-2 z-10">{corner}</div>}
        {overlay && <div className="absolute inset-x-0 bottom-0">{overlay}</div>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-0.5">
        <h3 className="text-[15px] font-semibold leading-snug">
          <button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {title}
          </button>
        </h3>
        {children && <div className="flex flex-col gap-1.5 text-[13px] text-muted">{children}</div>}
        {footer && <div className="relative z-10 -ml-1 mt-auto flex flex-wrap items-center gap-1 pt-1">{footer}</div>}
      </div>
    </article>
  );
}

/** Round overlay button for use in `corner`. */
export function CornerToggle({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'grid size-9 place-items-center rounded-full bg-surface/90 shadow-[var(--shadow-soft)] backdrop-blur transition hover:scale-105 active:scale-95',
        active ? 'text-rose' : 'text-ink/60 hover:text-ink',
      )}
    >
      <Heart className={cn('size-4', active && 'fill-current')} aria-hidden />
    </button>
  );
}

export function EditDeleteActions({ label, onEdit, onDelete }: { label: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="ml-auto flex">
      <IconButton icon={Pencil} label={`${label} bearbeiten`} onClick={onEdit} className="size-8 [&_svg]:size-4" />
      <IconButton icon={Trash2} label={`${label} löschen`} onClick={onDelete} className="size-8 hover:!bg-danger-soft hover:!text-danger [&_svg]:size-4" />
    </div>
  );
}

/** Responsive card grid used by all collection pages. */
export function CardGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn('grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4', className)}>{children}</ul>;
}
