import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ScoresProviderState } from '../../hooks/useScoresProvider';
import { scoresSettingsFixture } from '../../mocks/fixtures';
import { ServerSettings } from './ServerSettings';

const makeScores = (overrides: Partial<ScoresProviderState> = {}): ScoresProviderState => ({
  status: 'ready',
  retry: vi.fn(),
  settings: scoresSettingsFixture,
  draft: null,
  result: null,
  isSaving: false,
  edit: vi.fn(),
  changeDraft: vi.fn(),
  test: vi.fn(),
  save: vi.fn(),
  cancel: vi.fn(),
  ...overrides,
});

const scoresCard = () => screen.getByRole('region', { name: 'Scores provider' });

describe('ServerSettings', () => {
  it('shows the provider, the masked key ending and the refresh interval', async () => {
    const scores = makeScores();
    render(<ServerSettings scores={scores} />);
    const card = scoresCard();
    expect(card).toHaveTextContent('Connected');
    expect(card).toHaveTextContent('Provider football-data.org');
    expect(card).toHaveTextContent('API key ending in ••••••••••••3f9a');
    expect(card).toHaveTextContent('Live refresh every 15 s · fixtures daily');
    await userEvent.click(within(card).getByRole('button', { name: 'Change provider' }));
    expect(scores.edit).toHaveBeenCalledOnce();
  });

  it('edits, tests, saves and cancels from the form', async () => {
    const changeDraft = vi.fn();
    const scores = makeScores({
      draft: { provider: 'football_data', key: '', refreshSeconds: 15 },
      result: { tone: 'ok', text: 'Connection works with football-data.org' },
      changeDraft,
    });
    render(<ServerSettings scores={scores} />);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Provider' }), 'Sportmonks');
    await userEvent.type(screen.getByLabelText('API key'), 'k');
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Live refresh' }),
      'Every 30 s',
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      '✓ Connection works with football-data.org',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Test connection' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(changeDraft.mock.calls).toEqual([
      [{ provider: 'sportmonks' }],
      [{ key: 'k' }],
      [{ refreshSeconds: 30 }],
    ]);
    expect(scores.test).toHaveBeenCalledOnce();
    expect(scores.save).toHaveBeenCalledOnce();
    expect(scores.cancel).toHaveBeenCalledOnce();
  });

  it('offers set-up, with no provider picked, when none is set', async () => {
    const scores = makeScores({
      settings: { ...scoresSettingsFixture, provider: null, keyLast4: null },
    });
    const { rerender } = render(<ServerSettings scores={scores} />);
    expect(scoresCard()).toHaveTextContent('Not set up');
    await userEvent.click(screen.getByRole('button', { name: 'Set up provider' }));
    expect(scores.edit).toHaveBeenCalledOnce();

    rerender(
      <ServerSettings
        scores={{ ...scores, draft: { provider: null, key: '', refreshSeconds: 15 } }}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Provider' })).toHaveDisplayValue(
      'Choose a provider',
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Test connection' })).toBeDisabled();
  });

  it('shows a failed test or save in the status line', () => {
    const scores = makeScores({
      draft: { provider: 'football_data', key: 'abcd', refreshSeconds: 15 },
      result: { tone: 'error', text: 'Couldn’t save: Saving a provider key is not built yet' },
    });
    render(<ServerSettings scores={scores} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Couldn’t save: Saving a provider key is not built yet',
    );
  });

  it('keeps X off until it is built', () => {
    render(<ServerSettings scores={makeScores()} />);
    const add = screen.getByRole('button', { name: 'Add API key' });
    expect(add).toBeDisabled();
    expect(add).toHaveAttribute('title', 'Coming soon');
  });

  it('shows loading, then an error with a retry', async () => {
    const { rerender } = render(
      <ServerSettings scores={makeScores({ status: 'loading', settings: null })} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading the scores provider…');
    const scores = makeScores({ status: 'error', settings: null });
    rerender(<ServerSettings scores={scores} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(scores.retry).toHaveBeenCalledOnce();
  });
});
