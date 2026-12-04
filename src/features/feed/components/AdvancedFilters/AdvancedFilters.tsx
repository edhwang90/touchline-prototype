import { FunnelX, Search, X } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { Button, Tooltip } from '@/components/ui';
import { useFeedFiltersStore } from '@/store';
import { selectableDays } from '../../hooks/useFeed';
import { useSourceFilter } from '../../hooks/useSourceFilter';
import './AdvancedFilters.scss';

/** The Advanced filters panel's id, for its toggle's `aria-controls`. */
export const ADVANCED_FILTERS_ID = 'advanced-filters';

/** The id of the Advanced filters button in the filter row, which takes focus back on close. */
export const ADVANCED_FILTERS_TOGGLE_ID = 'advanced-filters-toggle';

/**
 * Home's Advanced filters panel on the right, opened from the filter row: the feed's finer filters.
 * Search, a date range (today and the days stories are kept for) and sources. Clear filters resets
 * these and the type pills, but not the sort or the Following rail.
 */
export const AdvancedFilters = () => {
  const open = useFeedFiltersStore((state) => state.advancedOpen);
  const setOpen = useFeedFiltersStore((state) => state.setAdvancedOpen);
  const search = useFeedFiltersStore((state) => state.search);
  const setSearch = useFeedFiltersStore((state) => state.setSearch);
  const from = useFeedFiltersStore((state) => state.from);
  const setFrom = useFeedFiltersStore((state) => state.setFrom);
  const to = useFeedFiltersStore((state) => state.to);
  const setTo = useFeedFiltersStore((state) => state.setTo);
  const clearFilters = useFeedFiltersStore((state) => state.clearFilters);
  const { earliest, latest } = selectableDays(new Date());
  const sourceFilter = useSourceFilter();

  // A date typed past the limits isn't taken, so the input goes back to the last good one.
  const pick = (set: (day: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.validity.valid) set(event.target.value);
  };

  const close = () => {
    setOpen(false);
    // The close button goes with the panel, so focus returns to the button that opened it.
    document.getElementById(ADVANCED_FILTERS_TOGGLE_ID)?.focus();
  };

  // Always rendered, so it can slide out as well as in. Inert while closed: nothing in it can be
  // reached, even mid-slide.
  return (
    <aside
      id={ADVANCED_FILTERS_ID}
      className={open ? 'advanced-filters advanced-filters-open' : 'advanced-filters'}
      aria-label="Advanced filters"
      inert={!open}
    >
      <div className="advanced-filters-top">
        <Button className="advanced-filters-clear" onClick={clearFilters}>
          <FunnelX size={16} aria-hidden="true" />
          Clear filters
        </Button>
        <Button
          className="advanced-filters-close"
          aria-label="Close advanced filters"
          onClick={close}
        >
          <X size={14} aria-hidden="true" />
        </Button>
      </div>

      <label className="advanced-filters-field">
        <span className="advanced-filters-label">Search</span>
        <span className="advanced-filters-search">
          <Search size={13} aria-hidden="true" className="advanced-filters-search-icon" />
          <input
            type="search"
            className="advanced-filters-input"
            placeholder="Title, source, club or league"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </span>
      </label>

      <fieldset className="advanced-filters-field advanced-filters-group">
        <legend className="advanced-filters-label">Date range</legend>
        <div className="advanced-filters-dates">
          <label className="advanced-filters-date">
            From
            <input
              type="date"
              className="advanced-filters-date-input"
              value={from}
              min={earliest}
              max={to || latest}
              onChange={pick(setFrom)}
            />
          </label>
          <label className="advanced-filters-date">
            To
            <input
              type="date"
              className="advanced-filters-date-input"
              value={to}
              min={from || earliest}
              max={latest}
              onChange={pick(setTo)}
            />
          </label>
        </div>
      </fieldset>

      <fieldset className="advanced-filters-field advanced-filters-group">
        <legend className="advanced-filters-label">Sources</legend>
        {sourceFilter.status === 'loading' && (
          <p className="advanced-filters-note">Loading sources…</p>
        )}
        {sourceFilter.status === 'error' && (
          <p className="advanced-filters-note">Couldn’t load sources.</p>
        )}
        {sourceFilter.status === 'ready' && (
          <>
            <label className="advanced-filters-check advanced-filters-check-all">
              <input
                type="checkbox"
                checked={sourceFilter.allChecked}
                // Ticks in part when some sources are ticked; only the DOM can say so.
                ref={(box) => {
                  if (box) box.indeterminate = sourceFilter.someChecked;
                }}
                onChange={sourceFilter.toggleAll}
              />
              All sources
            </label>
            {sourceFilter.groups.map((group) => (
              <fieldset key={group.label} className="advanced-filters-group advanced-filters-type">
                <legend className="advanced-filters-type-label">{group.label}</legend>
                <ul className="advanced-filters-sources">
                  {group.sources.map((source) => (
                    <li key={source.name}>
                      <Tooltip
                        className="advanced-filters-hint"
                        trigger={
                          // A double-click's two clicks tick and untick it, then it's the only one.
                          <label
                            className="advanced-filters-check"
                            onDoubleClick={() => sourceFilter.solo(source.name)}
                          >
                            <input
                              type="checkbox"
                              checked={source.checked}
                              onChange={() => sourceFilter.toggle(source.name)}
                            />
                            {source.name}
                          </label>
                        }
                      >
                        Double-click for exclusive filter
                      </Tooltip>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ))}
          </>
        )}
      </fieldset>
    </aside>
  );
};
