import assert from 'node:assert/strict';
import {
  type ApiMatch,
  changedRows,
  createTeamMatcher,
  parseMatches,
  teamKey,
  toMatchRows,
  toRound,
  withGoals,
  withoutRegressions,
} from './sync.ts';

const CLUBS = [
  'Liverpool',
  'Bayern Munich',
  'Köln',
  'Inter Milan',
  'AC Milan',
  'Roma',
  'Paris Saint-Germain',
  'Paris FC',
  'Brest',
  'Brighton',
  'Tottenham Hotspur',
  'Atlético Madrid',
  'Real Betis',
  'Bodø/Glimt',
  'Club Brugge',
  'Lyon',
  'Rennes',
];

Deno.test('names rounds the way the live panel shows them', () => {
  assert.equal(toRound('REGULAR_SEASON', 14), 'Matchday 14');
  assert.equal(toRound('LEAGUE_STAGE', 6), 'League phase');
  assert.equal(toRound('LAST_16', null), 'Round of 16');
  assert.equal(toRound('THIRD_PLACE', null), 'Third place');
});

Deno.test('reduces team names to compare them', () => {
  assert.equal(teamKey('1. FC Köln'), 'koln');
  assert.equal(teamKey('Club Brugge KV'), 'club brugge');
  assert.equal(teamKey('FK Bodø/Glimt'), 'bodo glimt');
});

Deno.test('matches football-data.org teams to catalog clubs, by full name or short name', () => {
  const match = createTeamMatcher(CLUBS);
  const club = (name: string, shortName: string | null = null) => match({ name, shortName });
  assert.equal(club('Liverpool FC', 'Liverpool'), 'Liverpool');
  assert.equal(club('FC Bayern München', 'Bayern'), 'Bayern Munich');
  assert.equal(club('1. FC Köln', 'Köln'), 'Köln');
  assert.equal(club('FC Internazionale Milano', 'Inter'), 'Inter Milan');
  assert.equal(club('AC Milan', 'Milan'), 'AC Milan');
  assert.equal(club('AS Roma', 'Roma'), 'Roma');
  assert.equal(club('Paris Saint-Germain FC', 'PSG'), 'Paris Saint-Germain');
  assert.equal(club('Paris FC', 'Paris FC'), 'Paris FC');
  assert.equal(club('Stade Brestois 29', 'Brest'), 'Brest');
  assert.equal(club('Brighton & Hove Albion FC', 'Brighton Hove'), 'Brighton');
  assert.equal(club('Olympique Lyonnais', 'Olympique Lyon'), 'Lyon');
  assert.equal(club('Stade Rennais FC 1901', 'Stade Rennais'), 'Rennes');
  assert.equal(club('Tottenham Hotspur FC', 'Tottenham'), 'Tottenham Hotspur');
  assert.equal(club('Club Atlético de Madrid', 'Atleti'), 'Atlético Madrid');
  assert.equal(club('Real Betis Balompié', 'Real Betis'), 'Real Betis');
  assert.equal(club('FK Bodø/Glimt', 'Bodø/Glimt'), 'Bodø/Glimt');
  assert.equal(club('Club Brugge KV', 'Club Brugge'), 'Club Brugge');
  assert.equal(club('Wolverhampton Wanderers FC', 'Wolves'), null);
});

const KICKOFF = '2026-12-05T15:00:00Z';
const minutesIn = (minutes: number) => new Date(Date.parse(KICKOFF) + minutes * 60_000);

const match = (overrides: Partial<ApiMatch> = {}): ApiMatch => ({
  id: 1,
  competitionCode: 'PL',
  utcDate: KICKOFF,
  status: 'TIMED',
  stage: 'REGULAR_SEASON',
  matchday: 15,
  minute: null,
  venue: null,
  home: { name: 'Liverpool FC', shortName: 'Liverpool', tla: 'LIV' },
  away: { name: 'Tottenham Hotspur FC', shortName: 'Tottenham', tla: 'TOT' },
  homeGoals: null,
  awayGoals: null,
  ...overrides,
});

const rowsOf = (matches: ApiMatch[], now = minutesIn(0)) =>
  toMatchRows(matches, 'Premier League', createTeamMatcher(CLUBS), now).rows;

Deno.test('reads matches, skipping ties whose teams aren’t known yet', () => {
  const body = {
    matches: [
      {
        id: 7,
        competition: { code: 'PL' },
        utcDate: KICKOFF,
        status: 'IN_PLAY',
        minute: 61,
        stage: 'REGULAR_SEASON',
        matchday: 15,
        homeTeam: { name: 'Liverpool FC', shortName: 'Liverpool', tla: 'LIV' },
        awayTeam: { name: 'Tottenham Hotspur FC', shortName: 'Tottenham', tla: 'TOT' },
        score: { fullTime: { home: 2, away: 0 } },
      },
      {
        id: 8,
        utcDate: '2027-03-10T20:00:00Z',
        status: 'TIMED',
        stage: 'LAST_16',
        homeTeam: { name: null },
        awayTeam: { name: null },
      },
    ],
  };
  assert.deepEqual(parseMatches(body), [
    match({ id: 7, status: 'IN_PLAY', minute: 61, homeGoals: 2, awayGoals: 0 }),
  ]);
  assert.throws(() => parseMatches({ message: 'nope' }), /no matches list/);
});

Deno.test(
  'keeps the score from kick-off and the minute while on, and takes postponed ones off',
  () => {
    const result = toMatchRows(
      [
        match({ id: 1, status: 'FINISHED', minute: 90, homeGoals: 2, awayGoals: 1 }),
        match({
          id: 2,
          status: 'IN_PLAY',
          minute: 61,
          homeGoals: 1,
          awayGoals: 0,
          away: { name: 'Wolverhampton Wanderers FC', shortName: 'Wolves', tla: 'WOL' },
        }),
        match({ id: 3, status: 'POSTPONED' }),
        match({ id: 4, status: 'SOMETHING_NEW' }),
        match({ id: 5, homeGoals: 0, awayGoals: 0 }),
      ],
      'Premier League',
      createTeamMatcher(CLUBS),
      minutesIn(70),
    );
    assert.deepEqual(
      result.rows.map((r) => [
        r.football_data_id,
        r.status,
        r.minute,
        r.home_score,
        r.away_score,
        r.away_team,
        r.away_code,
      ]),
      [
        [1, 'finished', null, 2, 1, 'Tottenham Hotspur', 'TOT'],
        [2, 'live', 61, 1, 0, 'Wolves', 'WOL'],
        [5, 'scheduled', null, null, null, 'Tottenham Hotspur', 'TOT'],
      ],
    );
    assert.equal(result.rows[0]?.round, 'Matchday 15');
    assert.equal(result.rows[0]?.kickoff_at, '2026-12-05T15:00:00.000Z');
    assert.deepEqual(result.off, [3]);
    assert.deepEqual(result.unmatched, ['Wolverhampton Wanderers FC']);
    assert.deepEqual(result.unknownStatus, ['SOMETHING_NEW']);
  },
);

Deno.test('guesses the minute from kick-off when football-data.org sends none', () => {
  const minute = (status: string, played: number) =>
    rowsOf([match({ status, homeGoals: 0, awayGoals: 0 })], minutesIn(played))[0]?.minute;
  assert.equal(minute('IN_PLAY', 30), 30);
  assert.equal(minute('PAUSED', 52), 45);
  // 80 minutes after kick-off, with 15 of them half time.
  assert.equal(minute('IN_PLAY', 80), 65);
});

Deno.test('adds a goal at the minute the score rose, once', () => {
  const [before] = rowsOf([match({ status: 'IN_PLAY', minute: 23, homeGoals: 1, awayGoals: 0 })]);
  const stored = [{ ...before, goal_minutes: [23], last_event: '23′ Goal · Liverpool' }];

  const live = (homeGoals: number, awayGoals: number, minute: number) =>
    withGoals(rowsOf([match({ status: 'IN_PLAY', minute, homeGoals, awayGoals })]), stored)[0];
  assert.deepEqual(
    [live(2, 0, 61)?.goal_minutes, live(2, 0, 61)?.last_event],
    [[23, 61], '61′ Goal · Liverpool'],
  );
  assert.equal(live(1, 1, 70)?.last_event, '70′ Goal · Tottenham Hotspur');
  // Nothing new: the stored goals stay. A score taken back keeps one goal per point.
  assert.deepEqual(live(1, 0, 40)?.goal_minutes, [23]);
  assert.deepEqual([live(0, 0, 40)?.goal_minutes, live(0, 0, 40)?.last_event], [[], null]);

  // A rerun with the goal already stored adds nothing.
  const [second] = withGoals(
    rowsOf([match({ status: 'IN_PLAY', minute: 62, homeGoals: 2, awayGoals: 0 })]),
    [{ ...before, home_score: 2, goal_minutes: [23, 61], last_event: '61′ Goal · Liverpool' }],
  );
  assert.deepEqual(second?.goal_minutes, [23, 61]);

  // At full time the goals stay, and a match not started has none.
  const [finished, scheduled] = withGoals(
    rowsOf([match({ status: 'FINISHED', homeGoals: 1, awayGoals: 0 }), match({ id: 2 })]),
    stored,
  );
  assert.deepEqual([finished?.goal_minutes, finished?.last_event], [[23], '23′ Goal · Liverpool']);
  assert.deepEqual([scheduled?.goal_minutes, scheduled?.last_event], [[], null]);
});

Deno.test('skips a stale snapshot that would move a match backwards', () => {
  // What football-data.org sent at 20:44 on 9 December: every match as not started, hours late.
  const stale = rowsOf([
    match({ id: 1 }),
    match({ id: 2 }),
    match({ id: 3, status: 'IN_PLAY', minute: 80, homeGoals: 1, awayGoals: 0 }),
    match({ id: 4 }),
  ]);
  const [live, , finished] = rowsOf([
    match({ id: 1, status: 'IN_PLAY', minute: 43, homeGoals: 1, awayGoals: 3 }),
    match({ id: 2, status: 'PAUSED', minute: 45, homeGoals: 0, awayGoals: 0 }),
    match({ id: 3, status: 'FINISHED', homeGoals: 2, awayGoals: 0 }),
  ]);
  const stored = [
    { ...live, goal_minutes: [9, 20, 31, 38] },
    { ...finished, football_data_id: 2, status: 'half_time' },
    finished,
  ];

  // A started match isn't put back to not started, a finished one isn't put back to live, and a
  // match never stored is written.
  assert.deepEqual(
    withoutRegressions(stale, stored).map((r) => r.football_data_id),
    [4],
  );
  // Forwards is fine: half time to the second half, live to finished.
  const [secondHalf, fullTime] = rowsOf([
    match({ id: 2, status: 'IN_PLAY', minute: 46, homeGoals: 0, awayGoals: 0 }),
    match({ id: 1, status: 'FINISHED', homeGoals: 1, awayGoals: 3 }),
  ]);
  assert.deepEqual(withoutRegressions([secondHalf!, fullTime!], stored), [secondHalf, fullTime]);
});

Deno.test('writes only new and changed rows', () => {
  const rows = rowsOf([
    match({ id: 1 }),
    match({ id: 2, status: 'FINISHED', homeGoals: 1, awayGoals: 1 }),
    match({ id: 3 }),
    match({ id: 4, status: 'IN_PLAY', minute: 30, homeGoals: 0, awayGoals: 0 }),
  ]);
  const stored = [
    // Unchanged, as Postgres returns it: a different but equal timestamp.
    { ...rows[0], kickoff_at: '2026-12-05T15:00:00+00:00' },
    // It was scheduled; now it's finished.
    { ...rows[1], status: 'scheduled', home_score: null, away_score: null },
    // Only the minute moved on.
    { ...rows[3], minute: 29 },
  ];
  assert.deepEqual(
    changedRows(rows, stored).map((r) => r.football_data_id),
    [2, 3, 4],
  );
  assert.deepEqual(changedRows([{ ...rows[0]!, goal_minutes: [12] }], stored), [
    { ...rows[0], goal_minutes: [12] },
  ]);
});
