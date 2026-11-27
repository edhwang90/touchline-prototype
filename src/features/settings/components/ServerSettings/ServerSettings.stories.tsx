import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import type { ScoresProviderState } from '../../hooks/useScoresProvider';
import { scoresSettingsFixture } from '../../mocks/fixtures';
import { ServerSettings } from './ServerSettings';

const makeScores = (overrides: Partial<ScoresProviderState> = {}): ScoresProviderState => ({
  status: 'ready',
  retry: fn(),
  settings: scoresSettingsFixture,
  draft: null,
  result: null,
  isSaving: false,
  edit: fn(),
  changeDraft: fn(),
  test: fn(),
  save: fn(),
  cancel: fn(),
  ...overrides,
});

const editing = { provider: 'football_data', key: '', refreshSeconds: 15 } as const;

const meta = {
  title: 'Settings/ServerSettings',
  component: ServerSettings,
  args: { scores: makeScores() },
} satisfies Meta<typeof ServerSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Editing: Story = { args: { scores: makeScores({ draft: editing }) } };

export const Tested: Story = {
  args: {
    scores: makeScores({
      draft: editing,
      result: { tone: 'ok', text: 'Connection works with football-data.org' },
    }),
  },
};

export const TestFailed: Story = {
  args: {
    scores: makeScores({
      draft: editing,
      result: { tone: 'error', text: 'Couldn’t connect: test-scores-provider is not built yet' },
    }),
  },
};

/** No provider yet: there is no default, so the card offers set-up. */
export const Empty: Story = {
  args: {
    scores: makeScores({ settings: { ...scoresSettingsFixture, provider: null, keyLast4: null } }),
  },
};

export const Loading: Story = {
  args: { scores: makeScores({ status: 'loading', settings: null }) },
};

export const ErrorState: Story = {
  args: { scores: makeScores({ status: 'error', settings: null }) },
};

export const Dark: Story = { globals: { theme: 'dark' } };
