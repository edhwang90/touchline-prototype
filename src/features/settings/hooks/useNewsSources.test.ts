import { describe, expect, it } from 'vitest';
import { newsSourceFixtures } from '../mocks/fixtures';
import { buildNewsSources, sourceActivity, sourceLabel } from './useNewsSources';

const source = (id: string) => {
  const found = newsSourceFixtures.find((s) => s.id === id);
  if (!found) throw new Error(`No fixture ${id}`);
  return found;
};

describe('buildNewsSources', () => {
  it('lists added sources in the order they were added, and suggests the rest with a reason', () => {
    const { listed, suggestions } = buildNewsSources(newsSourceFixtures.toReversed());
    expect(listed.map((s) => s.id)).toEqual([
      'ns-official',
      'ns-official-rm',
      'ns-league',
      'ns-league-ll',
      'ns-beat',
      'ns-paper',
      'ns-blog',
      'ns-agg',
    ]);
    expect(suggestions.map((s) => s.name).toSorted()).toEqual([
      'Madrid fan site',
      'Regional paper',
      'Stats blog',
      'Wire service',
    ]);
  });

  it('offers back a removed source that was never a suggestion, after the ones with a reason', () => {
    const removed = { ...source('ns-paper'), addedAt: null };
    const { listed, suggestions } = buildNewsSources([removed, source('ns-wire')]);
    expect(listed).toEqual([]);
    expect(suggestions.map((s) => s.id)).toEqual(['ns-wire', 'ns-paper']);
  });
});

describe('sourceActivity', () => {
  it('says how many stories this month, or why there are none', () => {
    expect(sourceActivity(source('ns-official'))).toBe('23 this month');
    expect(sourceActivity(source('ns-agg'))).toBe('Paused');
    expect(sourceActivity(source('ns-regional'))).toBe('Just added');
    expect(sourceActivity({ ...source('ns-regional'), enabled: false })).toBe('Paused');
  });
});

describe('sourceLabel', () => {
  it('adds what a source covers, so same-named sources can be told apart', () => {
    expect(sourceLabel(source('ns-official'))).toBe('Official site (Liverpool)');
    expect(sourceLabel(source('ns-official-rm'))).toBe('Official site (Real Madrid)');
    expect(sourceLabel(source('ns-paper'))).toBe('National paper');
  });
});
