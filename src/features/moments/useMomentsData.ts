import { useMemo } from 'react';
import { useStore } from '@/hooks/useStore';
import type { MomentsData } from './upcoming';

/** The stores that hold dated things (timeline, dates, bucket list, memories). */
export function useMomentsData(): MomentsData {
  const timeline = useStore('timeline').items;
  const dates = useStore('dates').items;
  const bucket = useStore('bucket').items;
  const memories = useStore('memories').items;
  return useMemo(() => ({ timeline, dates, bucket, memories }), [timeline, dates, bucket, memories]);
}
