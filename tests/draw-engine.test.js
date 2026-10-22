const test = require('node:test');
const assert = require('node:assert/strict');

const { TEAMS } = require('../js/teams.js');
const {
  DrawValidationError,
  normalizePlayerName,
  validatePlayers,
  getEligibleTeams,
  shuffle,
  allocateTeams,
} = require('../js/draw-engine.js');

function expectDrawError(fn, code) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof DrawValidationError);
    assert.equal(error.code, code);
    return true;
  });
}

test('normalizePlayerName trims and collapses whitespace without removing accents', () => {
  assert.equal(normalizePlayerName('  João   da  Silva  '), 'João da Silva');
});

test('validatePlayers returns normalized names and rejects fewer than two players', () => {
  assert.deepEqual(validatePlayers(['  Ana ', 'Beto  Silva']), ['Ana', 'Beto Silva']);
  expectDrawError(() => validatePlayers(['Ana']), 'PLAYERS_MIN');
});

test('validatePlayers rejects empty and case-insensitive Unicode duplicate names', () => {
  expectDrawError(() => validatePlayers(['Ana', '   ']), 'PLAYER_EMPTY');
  expectDrawError(() => validatePlayers(['João', 'JOÃO']), 'PLAYER_DUPLICATE');
});

test('getEligibleTeams excludes selected teams that are disabled', () => {
  const [enabledSelected, disabledSelected, enabledUnselected] = TEAMS;
  const eligible = getEligibleTeams(
    [enabledSelected, disabledSelected, enabledUnselected],
    new Set([enabledSelected.id, enabledUnselected.id]),
    new Set([enabledSelected.id, disabledSelected.id]),
  );

  assert.deepEqual(eligible.map((team) => team.id), [enabledSelected.id]);
});

test('shuffle uses injected randomness and does not mutate the input', () => {
  const input = ['a', 'b', 'c', 'd'];
  const output = shuffle(input, () => 0);

  assert.deepEqual(output, ['b', 'c', 'd', 'a']);
  assert.deepEqual(input, ['a', 'b', 'c', 'd']);
});

test('allocateTeams validates teams per player and available pool size', () => {
  expectDrawError(
    () => allocateTeams({ players: ['Ana', 'Beto'], teams: TEAMS.slice(0, 4), teamsPerPlayer: 0 }),
    'TEAMS_PER_PLAYER',
  );
  expectDrawError(
    () => allocateTeams({ players: ['Ana', 'Beto'], teams: TEAMS.slice(0, 4), teamsPerPlayer: 4 }),
    'TEAMS_PER_PLAYER',
  );
  expectDrawError(
    () => allocateTeams({ players: ['Ana', 'Beto'], teams: TEAMS.slice(0, 3), teamsPerPlayer: 2 }),
    'TEAMS_INSUFFICIENT',
  );
});

test('allocateTeams distributes one to three unique teams in round order', () => {
  for (const teamsPerPlayer of [1, 2, 3]) {
    const pool = TEAMS.slice(0, teamsPerPlayer * 2);
    const result = allocateTeams({
      players: [' Ana ', 'Beto'],
      teams: pool,
      teamsPerPlayer,
      rng: () => 0,
    });

    assert.deepEqual(result.assignments.map((entry) => entry.player), ['Ana', 'Beto']);
    assert.deepEqual(
      result.drawOrder.map(({ playerIndex, slotIndex }) => [playerIndex, slotIndex]),
      Array.from({ length: teamsPerPlayer }, (_, slot) => [
        [0, slot],
        [1, slot],
      ]).flat(),
    );
    const drawnIds = result.drawOrder.map((entry) => entry.team.id);
    assert.equal(new Set(drawnIds).size, drawnIds.length);
  }
});

test('allocateTeams exposes shortage details for the interface', () => {
  assert.throws(
    () => allocateTeams({ players: ['Ana', 'Beto'], teams: TEAMS.slice(0, 3), teamsPerPlayer: 2 }),
    (error) => {
      assert.equal(error.code, 'TEAMS_INSUFFICIENT');
      assert.deepEqual(error.details, { required: 4, available: 3, missing: 1 });
      return true;
    },
  );
});

