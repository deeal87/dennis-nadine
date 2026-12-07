import { Info, Play } from 'lucide-react';
import type { Anime } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { SmartImage } from '@/components/ui/SmartImage';
import { toSafeUrl } from '@/lib/url';
import { usePhotoUrl } from '../photos/usePhotoUrl';

const imageSrc = (url?: string) => toSafeUrl(url) ?? (url?.startsWith('data:image/') ? url : undefined);
import { normalizeGenres } from './genres';
import { EpisodeProgress, episodeLabel } from './ProgressBar';
import { progressOf } from './progress';
import { useNextEpisode } from './useNextEpisode';
import { useAiring } from './useAiring';
import { airingLabel } from './anilist';

interface SpotlightProps {
  anime: Anime;
  /** Why this one is featured, e.g. "Platz 1 eurer Top 3". */
  reason: string;
  onOpen: () => void;
}

/** Streaming-style feature banner: blurred key art, poster, title and one clear action. Always dark. */
export function Spotlight({ anime, reason, onOpen }: SpotlightProps) {
  const next = useNextEpisode();
  const airing = useAiring(anime.status === 'watching' ? [anime] : [])[anime.id];
  const progress = progressOf(anime);
  const photo = usePhotoUrl(anime.coverUrl);
  const cover = photo.status === 'ready' ? photo.url : imageSrc(anime.coverUrl);
  const genres = normalizeGenres(anime.genres).slice(0, 3);

  return (
    <section aria-label={`Im Fokus: ${anime.title}`} className="relative isolate overflow-hidden rounded-2xl bg-[#0d0d10] text-white ring-1 ring-white/10">
      {cover && (
        <img src={cover} alt="" aria-hidden referrerPolicy="no-referrer" className="absolute inset-0 -z-10 size-full scale-125 object-cover opacity-45 blur-2xl" />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0d0d10] via-[#0d0d10]/80 to-[#0d0d10]/30" aria-hidden />
      <div className="flex items-end gap-5 p-5 sm:gap-7 sm:p-8">
        <div className="w-28 shrink-0 overflow-hidden rounded-xl shadow-[0_20px_40px_-12px_rgb(0_0_0/.6)] sm:w-40">
          <SmartImage src={anime.coverUrl} alt={anime.title} aspect="aspect-[2/3]" eager />
          {progress && <EpisodeProgress progress={progress} />}
        </div>
        <div className="flex min-w-0 flex-col gap-3 pb-1">
          <p className="text-[13px] font-medium text-[#ff9a52]">
            {reason} <span className="ml-1 text-white/45" lang="ja">注目</span>
          </p>
          <h2 className="text-[clamp(1.6rem,4vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.03em]">{anime.title}</h2>
          <p className="text-sm text-white/65">
            {[...genres, anime.episodes ? `${anime.episodes} Folgen` : null].filter(Boolean).join(' · ')}
            {progress && <span className="block text-white/85 sm:inline sm:before:content-['_·_']">{episodeLabel(progress)}</span>}
            {airing && <span className="block font-medium text-[#ff9a52]">Neu: {airingLabel(airing)}</span>}
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            {anime.status !== 'completed' && (
              <Button variant="accent" icon={Play} onClick={() => void next(anime)}>
                {anime.episodesWatched ? `Folge ${anime.episodesWatched + 1} gesehen` : 'Folge 1 gesehen'}
              </Button>
            )}
            <Button variant="ghost" icon={Info} onClick={onOpen} className="!text-white/80 hover:!bg-white/10 hover:!text-white">
              Details
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
