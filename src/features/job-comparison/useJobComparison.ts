import { useSyncExternalStore } from 'react';
import { getComparisonJobs, subscribeComparisonJobs, type ComparisonJob } from './jobComparisonStore';

const emptySelection: readonly ComparisonJob[] = [];

export function useJobComparison(): readonly ComparisonJob[] {
  return useSyncExternalStore(subscribeComparisonJobs, getComparisonJobs, () => emptySelection);
}
