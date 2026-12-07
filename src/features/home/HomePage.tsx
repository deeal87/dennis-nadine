import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Hero } from './Hero';
import { TodayCard } from './TodayCard';
import { StatCards } from './StatCards';
import { WorldOverview } from './WorldOverview';
import { ActivityFeed } from './ActivityFeed';
import { UpNext } from '../moments/UpNext';
import { useNavigate } from 'react-router';
import { useStore } from '@/hooks/useStore';
import { PATHS, withDetail } from '@/app/paths';
import { ContinueWatching } from '../anime/ContinueWatching';
import { continueWatching } from '../anime/progress';

export default function HomePage() {
  useDocumentTitle('');
  const navigate = useNavigate();
  const watching = continueWatching(useStore('anime').items);
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <Hero />
      <UpNext />
      <TodayCard />
      <ContinueWatching items={watching} onOpen={(a) => navigate(withDetail(PATHS.anime, a.id))} />
      <StatCards />
      <WorldOverview />
      <ActivityFeed />
    </div>
  );
}
