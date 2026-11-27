import type { Meta, StoryObj } from '@storybook/react-vite';
import { CoverTags } from './CoverTags';

const meta = {
  title: 'Settings/CoverTags',
  component: CoverTags,
  args: {
    tags: [
      { name: 'Liverpool', crest: { code: 'LI', kind: 'club', tone: 'red' } },
      { name: 'Real Madrid', crest: { code: 'RM', kind: 'club', tone: 'indigo' } },
      { name: 'Premier League', crest: { code: 'PL', kind: 'league', tone: 'accent' } },
    ],
  },
} satisfies Meta<typeof CoverTags>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithoutCrest: Story = { args: { tags: [{ name: 'Elsewhere FC', crest: null }] } };

export const Empty: Story = { args: { tags: [] } };

export const Dark: Story = { globals: { theme: 'dark' } };
