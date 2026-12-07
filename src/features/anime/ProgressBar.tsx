import { cn } from '@/lib/cn';
import type { Progress } from './progress';

/** Thin streaming-style progress line, sits on the bottom edge of a poster. */
export function EpisodeProgress({ progress, className }: { progress: Progress; className?: string }) {
  if (progress.ratio === undefined) return null;
  return (
    <span
      role="progressbar"
      aria-label="Fortschritt"
      aria-valuemin={0}
      aria-valuemax={progress.total}
      aria-valuenow={progress.watched}
      className={cn('block h-1 w-full bg-black/25', className)}
    >
      <span className="block h-full bg-accent transition-[width] duration-500" style={{ width: `${progress.ratio * 100}%` }} />
    </span>
  );
}

export function episodeLabel(progress: Progress): string {
  if (progress.total && progress.watched >= progress.total) return `Alle ${progress.total} Folgen`;
  return progress.total ? `Folge ${progress.watched} von ${progress.total}` : `${progress.watched} Folgen gesehen`;
}
