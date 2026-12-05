import { deepStrictEqual, equal, match } from 'node:assert/strict';
import { parseSquad } from './squads.ts';

Deno.test('a squad response lists its players by id and name', () => {
  const body = {
    get: 'players/squads',
    parameters: { team: '40' },
    errors: [],
    results: 1,
    response: [
      {
        team: {
          id: 40,
          name: 'Liverpool',
          logo: 'https://media.api-sports.io/football/teams/40.png',
        },
        players: [
          {
            id: 306,
            name: 'Alisson Becker',
            age: 33,
            number: 1,
            position: 'Goalkeeper',
            photo: '',
          },
          {
            id: 1145,
            name: 'R. Gravenberch',
            age: 24,
            number: 38,
            position: 'Midfielder',
            photo: '',
          },
          {
            id: 1145,
            name: 'R. Gravenberch',
            age: 24,
            number: 38,
            position: 'Midfielder',
            photo: '',
          },
          { name: 'R. Araújo', age: 26, number: 4, position: 'Defender', photo: '' },
          { id: 290, name: '', position: 'Defender' },
        ],
      },
    ],
  };
  deepStrictEqual(parseSquad(body), {
    players: [
      { id: 306, name: 'Alisson Becker' },
      { id: 1145, name: 'R. Gravenberch' },
    ],
    error: null,
  });
});

Deno.test('an empty response is a squad with no players', () => {
  deepStrictEqual(parseSquad({ errors: [], response: [] }), { players: [], error: null });
});

Deno.test('errors as an object fail the request, though the status was 200', () => {
  const result = parseSquad({
    errors: { requests: 'You have reached the request limit for the day' },
    response: [],
  });
  equal(result.players, null);
  match(result.error ?? '', /request limit for the day/);
});

Deno.test('errors as a non-empty array fail the request', () => {
  const result = parseSquad({ errors: ['The Team field must contain an integer.'], response: [] });
  equal(result.players, null);
  match(result.error ?? '', /Team field/);
});

Deno.test('a body that is not a squad response fails', () => {
  equal(parseSquad('Service Unavailable').players, null);
  equal(parseSquad({ errors: [] }).players, null);
});
