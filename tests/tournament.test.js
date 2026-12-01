const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createRoundRobin,
  calculateStandings,
  createKnockout,
  recordMatchScore,
} = require('../js/tournament-engine.js');

test('round-robin generates correct matches for 3 players (1 leg and 2 legs)', () => {
  const players = [
    { id: 'p1', name: 'Ana' },
    { id: 'p2', name: 'Bruno' },
    { id: 'p3', name: 'Carlos' },
  ];
  const single = createRoundRobin({ players, legs: 1 });
  assert.equal(single.matches.length, 3);

  const double = createRoundRobin({ players, legs: 2 });
  assert.equal(double.matches.length, 6);
});

test('standings calculates points, goal difference and ordering accurately', () => {
  const players = [
    { id: 'p1', name: 'Ana' },
    { id: 'p2', name: 'Bruno' },
  ];
  const t = createRoundRobin({ players, legs: 1 });
  recordMatchScore(t, t.matches[0].id, { homeScore: 3, awayScore: 1 });

  const standings = calculateStandings({ players, matches: t.matches });
  assert.equal(standings[0].points, 3);
  assert.equal(standings[0].goalDifference, 2);
  assert.equal(standings[1].points, 0);
});

test('knockout advances winners and crowns champion including penalty tie-break', () => {
  const players = [
    { id: 'p1', name: 'Ana' },
    { id: 'p2', name: 'Bruno' },
    { id: 'p3', name: 'Carlos' },
    { id: 'p4', name: 'Duda' },
  ];
  const ko = createKnockout({ players, rng: () => 0.1 });
  assert.equal(ko.matches.length, 3);

  const semi1 = ko.matches[0];
  const semi2 = ko.matches[1];
  const final = ko.matches[2];

  recordMatchScore(ko, semi1.id, { homeScore: 2, awayScore: 0 });
  recordMatchScore(ko, semi2.id, { homeScore: 1, awayScore: 1, penaltyWinnerId: semi2.awayPlayerId });
  assert.equal(final.homePlayerId, semi1.homePlayerId);
  assert.equal(final.awayPlayerId, semi2.awayPlayerId);

  recordMatchScore(ko, final.id, { homeScore: 0, awayScore: 1 });
  assert.equal(ko.championId, semi2.awayPlayerId);
});
