import type { Meta, StoryObj } from '@storybook/react-vite';
import { useFeedFiltersStore } from '@/store';
import { AdvancedFilters } from './AdvancedFilters';

const meta = {
  title: 'Feed/AdvancedFilters',
  component: AdvancedFilters,
} satisfies Meta<typeof AdvancedFilters>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Open, with an empty search. */
export const Open: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ advancedOpen: true, search: '', from: '', to: '' });
  },
};

/** Closed: waits off the right edge, out of reach. */
export const Closed: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ advancedOpen: false });
  },
};

/** Open, with a search typed in. */
export const WithSearch: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({ advancedOpen: true, search: 'Liverpool', from: '', to: '' });
  },
};

/** Open, narrowed to three days. */
export const WithDateRange: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({
      advancedOpen: true,
      search: '',
      from: '2026-11-25',
      to: '2026-11-27',
    });
  },
};

/** Open, with one source unticked, so All sources is partly ticked. */
export const WithSourceUnticked: Story = {
  beforeEach: () => {
    useFeedFiltersStore.setState({
      advancedOpen: true,
      search: '',
      from: '',
      to: '',
      excludedSources: ['Transfer blog'],
    });
  },
};
