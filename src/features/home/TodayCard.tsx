import { useState } from 'react';
import { Link } from 'react-router';
import { useStore } from '@/hooks/useStore';
import { buttonClasses } from '@/components/ui/Button';
import { PATHS } from '@/app/paths';
import { ArrowUpRight, Clapperboard, CookingPot, Dices, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import { DateRoulette } from '../roulette/DateRoulette';
import { RouletteDialog } from '../roulette/RouletteDialog';
import { pickAnime, pickRecipe, pickSurprise } from '../roulette/pickers';

type Picker = 'dates' | 'anime' | 'recipe' | 'surprise' | null;

const OPTIONS = [
  { id: 'surprise', icon: Sparkles, label: 'Überrasche uns', hint: 'Anime, Rezept, Date oder Traum' },
  { id: 'dates', icon: Dices, label: 'Date-Roulette', hint: 'Bekannt oder neu entdeckt' },
  { id: 'anime', icon: Clapperboard, label: 'Anime auslosen', hint: 'Aus eurer Watchlist' },
  { id: 'recipe', icon: CookingPot, label: 'Rezept auslosen', hint: 'Was kochen wir?' },
] as const;

export function TodayCard() {
  const [open, setOpen] = useState<Picker>(null);
  const anime = useStore('anime').items;
  const recipes = useStore('recipes').items;
  const dates = useStore('dates').items;
  const bucket = useStore('bucket').items;
  const close = () => setOpen(null);

  return (
    <section aria-labelledby="today-title" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="today-title" className="text-xl font-semibold">
          Was machen wir heute?
        </h2>
        <p className="hidden text-sm text-muted sm:block">Der Zufall entscheidet aus allem, was ihr gespeichert habt.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {OPTIONS.map(({ id, icon: Icon, label, hint }, index) => (
          <button
            key={id}
            type="button"
            onClick={() => setOpen(id)}
            className={cn(
              'group flex min-h-32 flex-col justify-between rounded-2xl border p-4 text-left transition active:scale-[0.99]',
              index === 0 ? 'border-ink bg-ink text-bg hover:opacity-90' : 'border-line bg-surface hover:border-ink/25',
            )}
          >
            <span className="flex items-start justify-between">
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              <ArrowUpRight className="size-4 opacity-40 transition group-hover:opacity-100" aria-hidden />
            </span>
            <span>
              <span className="block text-[15px] font-semibold">{label}</span>
              <span className={cn('block text-[13px]', index === 0 ? 'text-bg/65' : 'text-muted')}>{hint}</span>
            </span>
          </button>
        ))}
      </div>

      <DateRoulette open={open === 'dates'} onClose={close} places={dates} />
      <RouletteDialog
        open={open === 'anime'}
        onClose={close}
        title="Anime auswählen"
        headline="Heute schauen wir"
        spinLabel="Anime auslosen"
        spin={(prev) => pickAnime(anime, prev)}
        emptyText="Kein offener Anime da – alles geschaut? Tragt neue ein!"
        emptyAction={
          <Link to={PATHS.anime} onClick={close} className={buttonClasses('secondary')}>
            Zu den Anime
          </Link>
        }
      />
      <RouletteDialog
        open={open === 'recipe'}
        onClose={close}
        title="Rezept auswählen"
        headline="Heute kochen wir"
        spinLabel="Rezept auslosen"
        spin={(prev) => pickRecipe(recipes, prev)}
        emptyText="Noch keine Rezepte gespeichert."
        emptyAction={
          <Link to={PATHS.recipes} onClick={close} className={buttonClasses('secondary')}>
            Rezept hinzufügen
          </Link>
        }
      />
      <RouletteDialog
        open={open === 'surprise'}
        onClose={close}
        title="Überraschung"
        headline="Das Schicksal hat entschieden"
        spin={(prev) => pickSurprise({ anime, recipes, dates, bucket }, prev)}
        emptyText="Noch nichts zum Überraschen da – füllt eure Welt mit Anime, Rezepten, Dates oder Träumen."
      />
    </section>
  );
}
