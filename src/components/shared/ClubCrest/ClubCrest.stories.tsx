import type { Meta, StoryObj } from '@storybook/react-vite';
import { ClubCrest } from './ClubCrest';

const meta = {
  title: 'Shared/ClubCrest',
  component: ClubCrest,
  args: { code: 'LI', kind: 'club', tone: 'red', size: 'md' },
} satisfies Meta<typeof ClubCrest>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Club: Story = {};

export const Indigo: Story = { args: { code: 'RM', tone: 'indigo' } };

export const NeutralClub: Story = { args: { code: 'SEV', tone: 'neutral', size: 'lg' } };

export const FollowedLeague: Story = { args: { code: 'PL', kind: 'league', tone: 'accent' } };

export const OtherLeague: Story = {
  args: { code: 'SA', kind: 'league', tone: 'neutral', size: 'sm' },
};

export const Everything: Story = { args: { code: 'ALL', kind: 'league', tone: 'strong' } };
