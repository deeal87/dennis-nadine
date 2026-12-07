import { Play } from 'lucide-react';
import type { Anime } from '@/types/models';
import { SmartImage } from '@/components/ui/SmartImage';
import { EpisodeProgress, episodeLabel } from './ProgressBar';
import { progressOf } from './progress';
import { useNextEpisode } from './useNextEpisode';
import { useAiring } from './useAiring';
import { airingLabel } from './anilist';

interface ContinueWatchingProps {
  items: readonly Anime[];
  onOpen: (anime: Anime) => void;
  title?: string;
}

/** Horizontal poster rail of everything you're currently watching. */
export function ContinueWatching({ items, onOpen, title = 'Weiterschauen' }: ContinueWatchingProps) {
  const next = useNextEpisode();
  const airing = useAiring(items);
  if (items.length === 0) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <h2 className="flex items-baseline gap-2 text-xl font-semibold">
        {title}
        <span className="text-[13px] font-normal text-muted" lang="ja">
          続きを見る
        </span>
      </h2>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0">
        {items.map((anime) => {
          const progress = progressOf(anime) ?? { watched: 0 };
          return (
            <li key={anime.id} className="w-36 shrink-0 snap-start sm:w-44">
              <div className="group relative overflow-hidden rounded-xl bg-surface-2">
                <button type="button" onClick={() => onOpen(anime)} className="block w-full text-left" aria-label={`${anime.title} öffnen`}>
                  <SmartImage src={anime.coverUrl} alt={anime.title} aspect="aspect-[2/3]" className="transition duration-500 group-hover:scale-[1.03]" />
                </button>
                <button
                  type="button"
                  onClick={() => void next(anime)}
                  aria-label={`${anime.title}: nächste Folge gesehen`}
                  title="Nächste Folge gesehen"
                  className="absolute bottom-3 right-2 grid size-10 place-items-center rounded-full bg-accent text-on-accent shadow-[var(--shadow-lift)] transition hover:scale-105 active:scale-95"
                >
                  <Play className="size-4 translate-x-px fill-current" aria-hidden />
                </button>
                <EpisodeProgress progress={progress} className="absolute inset-x-0 bottom-0" />
              </div>
              <p className="mt-2 truncate text-sm font-semibold">{anime.title}</p>
              <p className="text-xs text-muted">{episodeLabel(progress)}</p>
              {airing[anime.id] && <p className="text-xs font-medium text-rose">{airingLabel(airing[anime.id]!)}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
