const test = require('node:test');
const assert = require('node:assert/strict');

const {
  STORAGE_KEY,
  createDefaultState,
  sanitizeState,
  loadState,
  saveState,
  resetTeamState,
  appendQuickDrawHistory,
  TOURNAMENT_STORAGE_KEY,
  loadTournament,
  saveTournament,
} = require('../js/storage.js');

const TEAM_IDS = ['a', 'b', 'c'];

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test('createDefaultState enables and selects every known team', () => {
  const state = createDefaultState(TEAM_IDS);
  assert.equal(state.version, 1);
  assert.equal(state.players.length, 2);
  assert.deepEqual(state.enabledIds, TEAM_IDS);
  assert.deepEqual(state.selectedIds, TEAM_IDS);
  assert.deepEqual(state.quickDrawHistory, []);
});

test('saveState and loadState round-trip a valid versioned state', () => {
  const storage = memoryStorage();
  const state = {
    ...createDefaultState(TEAM_IDS),
    players: [{ id: 'p1', name: 'Ana' }, { id: 'p2', name: 'Beto' }],
    teamsPerPlayer: 2,
    selectedIds: ['a', 'c'],
  };

  assert.deepEqual(saveState(storage, state), { ok: true, state, warning: null });
  assert.deepEqual(loadState(storage, TEAM_IDS), { ok: true, state, warning: null });
});

test('loadState falls back safely for malformed JSON and unknown versions', () => {
  const malformed = memoryStorage({ [STORAGE_KEY]: '{not-json' });
  const unknownVersion = memoryStorage({
    [STORAGE_KEY]: JSON.stringify({ ...createDefaultState(TEAM_IDS), version: 99 }),
  });

  assert.deepEqual(loadState(malformed, TEAM_IDS), {
    ok: false,
    state: createDefaultState(TEAM_IDS),
    warning: 'STORAGE_INVALID',
  });
  assert.deepEqual(loadState(unknownVersion, TEAM_IDS), {
    ok: false,
    state: createDefaultState(TEAM_IDS),
    warning: 'STORAGE_VERSION',
  });
});

test('loadState handles inaccessible storage without throwing', () => {
  const blocked = { getItem() { throw new Error('blocked'); } };
  assert.deepEqual(loadState(blocked, TEAM_IDS), {
    ok: false,
    state: createDefaultState(TEAM_IDS),
    warning: 'STORAGE_UNAVAILABLE',
  });
});

test('saveState preserves the supplied in-memory state when storage fails', () => {
  const state = { ...createDefaultState(TEAM_IDS), teamsPerPlayer: 3 };
  const blocked = { setItem() { throw new Error('quota'); } };

  const result = saveState(blocked, state);
  assert.equal(result.ok, false);
  assert.equal(result.warning, 'STORAGE_UNAVAILABLE');
  assert.deepEqual(result.state, state);
  assert.notEqual(result.state, state);
});

test('sanitizeState removes unknown and disabled team selections', () => {
  const candidate = {
    ...createDefaultState(TEAM_IDS),
    enabledIds: ['a', 'ghost'],
    selectedIds: ['a', 'b', 'ghost'],
  };

  const state = sanitizeState(candidate, TEAM_IDS);
  assert.deepEqual(state.enabledIds, ['a']);
  assert.deepEqual(state.selectedIds, ['a']);
});

test('resetTeamState restores teams without erasing players or history', () => {
  const state = {
    ...createDefaultState(TEAM_IDS),
    players: [{ id: 'p1', name: 'Ana' }, { id: 'p2', name: 'Beto' }],
    enabledIds: ['a'],
    selectedIds: [],
    quickDrawHistory: [{ id: 'draw-1' }],
  };

  const reset = resetTeamState(state, TEAM_IDS);
  assert.deepEqual(reset.players, state.players);
  assert.deepEqual(reset.quickDrawHistory, state.quickDrawHistory);
  assert.deepEqual(reset.enabledIds, TEAM_IDS);
  assert.deepEqual(reset.selectedIds, TEAM_IDS);
});

test('appendQuickDrawHistory keeps the 50 newest immutable entries', () => {
  let state = createDefaultState(TEAM_IDS);
  for (let index = 0; index < 55; index += 1) {
    state = appendQuickDrawHistory(state, { id: `draw-${index}` });
  }

  assert.equal(state.quickDrawHistory.length, 50);
  assert.equal(state.quickDrawHistory[0].id, 'draw-5');
  assert.equal(state.quickDrawHistory[49].id, 'draw-54');
});

test('new partial tournament formats round-trip without rebuilding their progression', () => {
  const fixtures = [
    { format: 'group-knockout', stage: 'groups', groups: [{ id: 'A', playerIds: ['p1', 'p2'] }], matches: [{ id: 'g-A-1', status: 'completed' }], knockout: null },
    { format: 'best-of-three', seriesWins: { p1: 1, p2: 0 }, matches: [{ id: 'bo3-1', status: 'completed' }, { id: 'bo3-2', status: 'pending' }] },
    { format: 'king-of-hill', currentKingId: 'p2', queue: ['p3', 'p1'], wins: { p1: 0, p2: 1, p3: 0 }, matches: [{ id: 'koh-1', status: 'completed' }, { id: 'koh-2', status: 'pending' }] },
  ];
  for (const fixture of fixtures) {
    const storage = memoryStorage();
    assert.equal(saveTournament(storage, fixture).ok, true);
    assert.deepEqual(loadTournament(storage).tournament, fixture);
    assert.notEqual(loadTournament(storage).tournament, fixture);
  }
});

test('tournament persistence tolerates invalid data and clearing', () => {
  const storage = memoryStorage({ [TOURNAMENT_STORAGE_KEY]: '{invalid' });
  assert.deepEqual(loadTournament(storage), { ok: false, tournament: null, warning: 'TOURNAMENT_INVALID' });
  assert.equal(saveTournament(storage, null).ok, true);
  assert.equal(loadTournament(storage).tournament, null);
});
