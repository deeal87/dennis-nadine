import { normalizeGenres } from './genres';
import type { Anime } from '@/types/models';
import { MediaCard, EditDeleteActions } from '@/components/cards/MediaCard';
import { Tag } from '@/components/ui/Tag';
import { RatingsSummary } from '@/components/ui/RatingStars';
import { Button } from '@/components/ui/Button';
import { ANIME_STATUS_META } from './config';
import { InterestBadges } from './InterestBadges';
import { Play } from 'lucide-react';
import { EpisodeProgress, episodeLabel } from './ProgressBar';
import { progressOf } from './progress';
import { useNextEpisode } from './useNextEpisode';

interface AnimeCardProps {
  anime: Anime;
  inTop3: boolean;
  top3Full: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddTop3: () => void;
}

export function AnimeCard({ anime, inTop3, top3Full, onOpen, onEdit, onDelete, onAddTop3 }: AnimeCardProps) {
  const status = ANIME_STATUS_META[anime.status];
  const progress = progressOf(anime);
  const next = useNextEpisode();
  return (
    <MediaCard
      title={anime.title}
      onOpen={onOpen}
      image={anime.coverUrl}
      fallbackEmoji="🎬"
      aspect="aspect-[2/3]"
      muted={anime.status === 'dropped'}
      badges={
        <Tag tone={status.tone} className="shadow-sm">
          {status.label}
        </Tag>
      }
      overlay={progress && <EpisodeProgress progress={progress} />}
      footer={
        <>
          {anime.status === 'watching' ? (
            <Button size="sm" variant="accent" icon={Play} onClick={() => void next(anime)}>
              Folge {(anime.episodesWatched ?? 0) + 1}
            </Button>
          ) : !inTop3 && anime.status !== 'completed' && anime.status !== 'dropped' && (
            <Button size="sm" variant="soft" onClick={onAddTop3} disabled={top3Full} title={top3Full ? 'Top 3 ist voll' : undefined}>
              Zur Top 3
            </Button>
          )}
          {inTop3 && anime.status !== 'watching' && <Tag tone="gold">In unserer Top 3</Tag>}
          <EditDeleteActions label={anime.title} onEdit={onEdit} onDelete={onDelete} />
        </>
      }
    >
      {progress && anime.status !== 'completed' && <p className="text-rose">{episodeLabel(progress)}</p>}
      <InterestBadges people={anime.interestedBy} />
      {anime.genres.length > 0 && <p className="line-clamp-1">{normalizeGenres(anime.genres).join(' · ')}</p>}
      <RatingsSummary ratings={anime} />
    </MediaCard>
  );
}
