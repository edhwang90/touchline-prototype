import { Button } from '@/components/ui';
import { useFeedFiltersStore } from '@/store';
import type { FeedFilter } from '../../types/feed.types';
import './FeedFilters.scss';

const FILTERS: ReadonlyArray<{ value: FeedFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'news', label: 'News' },
  { value: 'transfer', label: 'Transfers' },
  { value: 'rumour', label: 'Rumours' },
];

/** All / News / Transfers / Rumours toggles for the feed. */
export const FeedFilters = () => {
  const type = useFeedFiltersStore((state) => state.type);
  const setType = useFeedFiltersStore((state) => state.setType);

  return (
    <div role="group" aria-label="Filter by type" className="feed-filters">
      {FILTERS.map((filter) => (
        <Button
          key={filter.value}
          variant="pill"
          pressed={type === filter.value}
          onClick={() => setType(filter.value)}
        >
          {filter.label}
        </Button>
      ))}
    </div>
  );
};
