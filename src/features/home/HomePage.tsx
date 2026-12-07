import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Hero } from './Hero';
import { TodayCard } from './TodayCard';
import { StatCards } from './StatCards';
import { WorldOverview } from './WorldOverview';
import { ActivityFeed } from './ActivityFeed';

export default function HomePage() {
  useDocumentTitle('');
  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <Hero />
      <TodayCard />
      <StatCards />
      <WorldOverview />
      <ActivityFeed />
    </div>
  );
}
