import { useEffect, useState } from 'react';
import { Check, Plus, Star } from 'lucide-react';
import type { Anime } from '@/types/models';
import { animeRepository } from '@/data/repositories';
import { SmartImage } from '@/components/ui/SmartImage';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { fetchRecommendations, type Recommendation } from './anilist';

/** "Passt zu euch": AniList favourites in your top genres, one tap to put them on the list. */
export function Recommendations({ anime }: { anime: readonly Anime[] }) {
  const toast = useToast();
  const [items, setItems] = useState<Recommendation[] | null>(null);
  const [added, setAdded] = useState<Set<number>>(new Set());
  const signature = anime.map((a) => `${a.id}:${a.status}:${a.genres.join(',')}:${a.dennisRating ?? ''}${a.nadineRating ?? ''}`).join('|');

  useEffect(() => {
    const controller = new AbortController();
    void fetchRecommendations(anime, controller.signal).then((list) => !controller.signal.aborted && setItems(list));
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  if (!items || items.length === 0) return null;

  const add = async (rec: Recommendation) => {
    await animeRepository.create({ title: rec.title, coverUrl: rec.coverUrl, genres: rec.genres.slice(0, 4), episodes: rec.episodes, status: 'planned' });
    setAdded((prev) => new Set(prev).add(rec.id));
    toast({ message: `„${rec.title}“ steht jetzt auf eurer Liste` });
  };

  return (
    <section aria-label="Passt zu euch" className="flex flex-col gap-3">
      <div>
        <h2 className="flex items-baseline gap-2 text-xl font-semibold">
          Passt zu euch
          <span className="text-[13px] font-normal text-muted" lang="ja">
            おすすめ
          </span>
        </h2>
        <p className="text-sm text-muted">Beliebte Anime aus euren Lieblings-Genres, die noch nicht auf eurer Liste stehen. Quelle: AniList.</p>
      </div>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:scroll-px-0 sm:px-0">
        {items.map((rec) => {
          const done = added.has(rec.id);
          return (
            <li key={rec.id} className="w-36 shrink-0 snap-start sm:w-40">
              <div className="relative overflow-hidden rounded-xl bg-surface-2">
                <SmartImage src={rec.coverUrl} alt={rec.title} aspect="aspect-[2/3]" />
                {rec.score && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                    <Star className="size-3 fill-current text-[#ffc24d]" aria-hidden /> {(rec.score / 10).toFixed(1)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void add(rec)}
                  disabled={done}
                  aria-label={done ? `${rec.title} ist auf eurer Liste` : `${rec.title} merken`}
                  title={done ? 'Gemerkt' : 'Auf unsere Liste'}
                  className={cn(
                    'absolute bottom-2 right-2 grid size-9 place-items-center rounded-full shadow-[var(--shadow-lift)] transition active:scale-95',
                    done ? 'bg-surface text-ink' : 'bg-accent text-on-accent hover:scale-105',
                  )}
                >
                  {done ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                </button>
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug">{rec.title}</p>
              <p className="truncate text-xs text-muted">{[rec.year, rec.genres.slice(0, 2).join(' · ')].filter(Boolean).join(' · ')}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
