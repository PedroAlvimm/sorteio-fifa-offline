const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createRoundRobin,
  calculateStandings,
  createKnockout,
  createGroupKnockout,
  calculateGroupStandings,
  advanceGroupKnockout,
  createBestOfThree,
  createKingOfHill,
  canEditMatch,
  recordMatchScore,
} = require('../js/tournament-engine.js');

const makePlayers = (count) => Array.from({ length: count }, (_, index) => ({
  id: `p${index + 1}`,
  name: `Jogador ${String(index + 1).padStart(2, '0')}`,
}));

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

test('group knockout accepts only supported sizes and creates groups of four', () => {
  for (const count of [4, 8, 12, 16]) {
    const tournament = createGroupKnockout({ players: makePlayers(count), rng: () => 0.999 });
    assert.equal(tournament.groups.length, count / 4);
    assert.ok(tournament.groups.every((group) => group.playerIds.length === 4));
    assert.equal(tournament.matches.length, (count / 4) * 6);
    assert.ok(tournament.matches.every((match) => /^g-[A-D]-\d+$/.test(match.id)));
  }
  assert.throws(() => createGroupKnockout({ players: makePlayers(6) }), RangeError);
});

test('group standings use configured points and existing tie-break order', () => {
  const tournament = createGroupKnockout({
    players: makePlayers(4),
    pointRules: { win: 5, draw: 2, loss: 1 },
    rng: () => 0.999,
  });
  recordMatchScore(tournament, tournament.matches[0].id, { homeScore: 2, awayScore: 0 });
  const table = calculateGroupStandings(tournament, 'A');
  assert.equal(table[0].points, 5);
  const defeatedId = tournament.matches[0].awayPlayerId;
  assert.equal(table.find((row) => row.playerId === defeatedId).points, 1);
  assert.equal(table[0].goalDifference, 2);
});

test('group knockout advances only after every group score and propagates champion', () => {
  const tournament = createGroupKnockout({ players: makePlayers(4), rng: () => 0.999 });
  tournament.matches.slice(0, -1).forEach((match) => recordMatchScore(tournament, match.id, { homeScore: 1, awayScore: 0 }));
  assert.equal(advanceGroupKnockout(tournament), tournament);
  assert.equal(tournament.stage, 'groups');
  recordMatchScore(tournament, tournament.matches.at(-1).id, { homeScore: 1, awayScore: 0 });
  assert.equal(tournament.stage, 'knockout');
  assert.equal(tournament.qualifiedPlayerIds.length, 2);
  const final = tournament.knockout.matches[0];
  recordMatchScore(tournament, final.id, { homeScore: 0, awayScore: 0, penaltyWinnerId: final.homePlayerId });
  assert.equal(tournament.stage, 'complete');
  assert.equal(tournament.championId, final.homePlayerId);
});

test('twelve-player groups seed two best winners into byes and avoid immediate rematches', () => {
  const tournament = createGroupKnockout({ players: makePlayers(12), rng: () => 0.999 });
  tournament.matches.forEach((match) => recordMatchScore(tournament, match.id, { homeScore: 1, awayScore: 0 }));
  assert.equal(tournament.stage, 'knockout');
  assert.equal(tournament.qualifiedPlayerIds.length, 6);
  const firstRound = tournament.knockout.matches.filter((match) => match.round === 1);
  assert.equal(firstRound.filter((match) => match.status === 'bye').length, 2);
  const groupByPlayer = new Map(tournament.groups.flatMap((group) => group.playerIds.map((id) => [id, group.id])));
  firstRound.filter((match) => match.status === 'pending').forEach((match) => {
    assert.notEqual(groupByPlayer.get(match.homePlayerId), groupByPlayer.get(match.awayPlayerId));
  });
});

test('best of three requires two players and pre-creates three alternating matches', () => {
  assert.throws(() => createBestOfThree({ players: makePlayers(3) }), RangeError);
  const series = createBestOfThree({ players: makePlayers(2) });
  assert.equal(series.matches.length, 3);
  assert.deepEqual(series.matches.map((match) => match.homePlayerId), ['p1', 'p2', 'p1']);
  assert.deepEqual(series.seriesWins, { p1: 0, p2: 0 });
});

test('knockout draw rejects absent or non-participant penalty winner', () => {
  const knockout = createKnockout({ players: makePlayers(2), rng: () => 0.999 });
  const final = knockout.matches[0];
  assert.throws(() => recordMatchScore(knockout, final.id, { homeScore: 1, awayScore: 1 }), RangeError);
  assert.throws(() => recordMatchScore(knockout, final.id, { homeScore: 1, awayScore: 1, penaltyWinnerId: 'intruso' }), RangeError);
});

test('best of three finishes 2-0 and cancels the unused third game', () => {
  const series = createBestOfThree({ players: makePlayers(2) });
  recordMatchScore(series, 'bo3-1', { homeScore: 2, awayScore: 0 });
  recordMatchScore(series, 'bo3-2', { homeScore: 0, awayScore: 1 });
  assert.equal(series.championId, 'p1');
  assert.equal(series.matches[2].status, 'cancelled');
  assert.equal(series.seriesWins.p1, 2);
});

test('best of three finishes 2-1 and accepts participant penalty winner', () => {
  const series = createBestOfThree({ players: makePlayers(2) });
  recordMatchScore(series, 'bo3-1', { homeScore: 0, awayScore: 1 });
  recordMatchScore(series, 'bo3-2', { homeScore: 0, awayScore: 0, penaltyWinnerId: 'p1' });
  recordMatchScore(series, 'bo3-3', { homeScore: 3, awayScore: 1 });
  assert.equal(series.championId, 'p1');
  assert.deepEqual(series.seriesWins, { p1: 2, p2: 1 });
});

test('best of three unlocks games in order and never enables a cancelled third game', () => {
  const series = createBestOfThree({ players: makePlayers(2) });
  assert.equal(canEditMatch(series, 'bo3-1'), true);
  assert.equal(canEditMatch(series, 'bo3-2'), false);
  assert.equal(canEditMatch(series, 'bo3-3'), false);
  assert.throws(() => recordMatchScore(series, 'bo3-3', { homeScore: 1, awayScore: 0 }), (error) => error.code === 'RESULT_LOCKED');
  recordMatchScore(series, 'bo3-1', { homeScore: 1, awayScore: 0 });
  assert.equal(canEditMatch(series, 'bo3-2'), true);
  recordMatchScore(series, 'bo3-2', { homeScore: 0, awayScore: 1 });
  assert.equal(series.matches[2].status, 'cancelled');
  assert.equal(canEditMatch(series, 'bo3-3'), false);
});

test('dependent results lock earlier matches while round robin remains editable', () => {
  const series = createBestOfThree({ players: makePlayers(2) });
  recordMatchScore(series, 'bo3-1', { homeScore: 1, awayScore: 0 });
  assert.equal(canEditMatch(series, 'bo3-1'), true);
  recordMatchScore(series, 'bo3-2', { homeScore: 1, awayScore: 0 });
  assert.equal(canEditMatch(series, 'bo3-1'), false);
  assert.throws(() => recordMatchScore(series, 'bo3-1', { homeScore: 0, awayScore: 1 }), (error) => error.code === 'RESULT_LOCKED');

  const league = createRoundRobin({ players: makePlayers(2) });
  recordMatchScore(league, league.matches[0].id, { homeScore: 1, awayScore: 0 });
  assert.equal(canEditMatch(league, league.matches[0].id), true);
});

test('king of the hill validates player count and target then creates one actionable match', () => {
  assert.throws(() => createKingOfHill({ players: makePlayers(2) }), RangeError);
  assert.throws(() => createKingOfHill({ players: makePlayers(17) }), RangeError);
  assert.throws(() => createKingOfHill({ players: makePlayers(3), targetWins: 1 }), RangeError);
  assert.throws(() => createKingOfHill({ players: makePlayers(3), targetWins: 6 }), RangeError);
  const tournament = createKingOfHill({ players: makePlayers(3), targetWins: 2, rng: () => 0.999 });
  assert.equal(tournament.currentKingId, 'p1');
  assert.deepEqual(tournament.queue, ['p2', 'p3']);
  assert.equal(tournament.matches.length, 1);
  assert.deepEqual(Object.keys(tournament.wins), ['p1', 'p2', 'p3']);
});

test('king of the hill rotates losers, preserves cumulative wins and crowns target winner', () => {
  const tournament = createKingOfHill({ players: makePlayers(3), targetWins: 2, rng: () => 0.999 });
  recordMatchScore(tournament, 'koh-1', { homeScore: 1, awayScore: 0 });
  assert.equal(tournament.currentKingId, 'p1');
  assert.deepEqual(tournament.queue, ['p3', 'p2']);
  recordMatchScore(tournament, 'koh-2', { homeScore: 0, awayScore: 1 });
  assert.equal(tournament.currentKingId, 'p3');
  assert.deepEqual(tournament.queue, ['p2', 'p1']);
  recordMatchScore(tournament, 'koh-3', { homeScore: 0, awayScore: 1 });
  recordMatchScore(tournament, 'koh-4', { homeScore: 0, awayScore: 0, penaltyWinnerId: 'p1' });
  assert.equal(tournament.championId, 'p1');
  assert.equal(tournament.wins.p1, 2);
  assert.equal(tournament.matches.length, 4);
});

test('king of the hill requires participant penalty winner and locks prior result after progression', () => {
  const tournament = createKingOfHill({ players: makePlayers(3), rng: () => 0.999 });
  assert.throws(() => recordMatchScore(tournament, 'koh-1', { homeScore: 1, awayScore: 1, penaltyWinnerId: 'intruso' }), RangeError);
  recordMatchScore(tournament, 'koh-1', { homeScore: 1, awayScore: 0 });
  assert.equal(canEditMatch(tournament, 'koh-1'), true);
  recordMatchScore(tournament, 'koh-2', { homeScore: 1, awayScore: 0 });
  assert.equal(canEditMatch(tournament, 'koh-1'), false);
  assert.throws(() => recordMatchScore(tournament, 'koh-1', { homeScore: 0, awayScore: 1 }), (error) => error.code === 'RESULT_LOCKED');
});

test('editing the latest king result replaces its progression without duplicating wins or matches', () => {
  const tournament = createKingOfHill({ players: makePlayers(3), targetWins: 3, rng: () => 0.999 });
  recordMatchScore(tournament, 'koh-1', { homeScore: 1, awayScore: 0 });
  recordMatchScore(tournament, 'koh-1', { homeScore: 0, awayScore: 1 });
  assert.deepEqual(tournament.wins, { p1: 0, p2: 1, p3: 0 });
  assert.equal(tournament.currentKingId, 'p2');
  assert.deepEqual(tournament.queue, ['p3', 'p1']);
  assert.equal(tournament.matches.length, 2);
  assert.deepEqual(tournament.matches.map((match) => match.id), ['koh-1', 'koh-2']);
});
