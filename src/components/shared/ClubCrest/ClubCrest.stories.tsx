import type { Meta, StoryObj } from '@storybook/react-vite';
import { ClubCrest } from './ClubCrest';

const meta = {
  title: 'Shared/ClubCrest',
  component: ClubCrest,
  args: { code: 'LI', kind: 'club', size: 'md' },
} satisfies Meta<typeof ClubCrest>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Club: Story = {};

export const LargeClub: Story = { args: { code: 'SEV', size: 'lg' } };

export const League: Story = { args: { code: 'PL', kind: 'league' } };

export const SmallLeague: Story = { args: { code: 'SA', kind: 'league', size: 'sm' } };

export const Everything: Story = { args: { code: 'ALL', kind: 'league', tone: 'strong' } };
