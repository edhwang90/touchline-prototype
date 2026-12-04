import { ArrowDownWideNarrow, ArrowUpNarrowWide, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui';
import { useFeedFiltersStore } from '@/store';
import type { FeedFilter } from '../../types/feed.types';
import { ADVANCED_FILTERS_ID, ADVANCED_FILTERS_TOGGLE_ID } from '../AdvancedFilters';
import './FeedFilters.scss';

const FILTERS: ReadonlyArray<{ value: FeedFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'news', label: 'News' },
  { value: 'transfer', label: 'Transfers' },
  { value: 'rumor', label: 'Rumors' },
];

/**
 * The feed's filter row: All / News / Transfers / Rumors toggles and the Advanced filters panel
 * toggle on the left, and the newest or oldest first sort on the right.
 */
export const FeedFilters = () => {
  const type = useFeedFiltersStore((state) => state.type);
  const setType = useFeedFiltersStore((state) => state.setType);
  const sort = useFeedFiltersStore((state) => state.sort);
  const setSort = useFeedFiltersStore((state) => state.setSort);
  const advancedOpen = useFeedFiltersStore((state) => state.advancedOpen);
  const setAdvancedOpen = useFeedFiltersStore((state) => state.setAdvancedOpen);
  const SortIcon = sort === 'newest' ? ArrowDownWideNarrow : ArrowUpNarrowWide;

  return (
    <div className="feed-filters">
      <div role="group" aria-label="Filter by type" className="feed-filters-types">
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
      <Button
        id={ADVANCED_FILTERS_TOGGLE_ID}
        className="feed-filters-action"
        aria-expanded={advancedOpen}
        aria-controls={ADVANCED_FILTERS_ID}
        onClick={() => setAdvancedOpen(!advancedOpen)}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Advanced filters
      </Button>
      <Button
        className="feed-filters-action feed-filters-sort"
        onClick={() => setSort(sort === 'newest' ? 'oldest' : 'newest')}
      >
        <SortIcon size={16} aria-hidden="true" />
        {sort === 'newest' ? 'Newest first' : 'Oldest first'}
      </Button>
    </div>
  );
};
