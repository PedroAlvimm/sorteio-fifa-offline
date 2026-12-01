const test = require('node:test');
const assert = require('node:assert/strict');

const { ModeHubError, createModeHub } = require('../js/mode-hub.js');

const modes = [
  { id: 'kickoff', destination: 'kickoff' },
  { id: 'quick-draw', destination: 'sorteio' },
  { id: 'round-robin', destination: 'campeonatos', preset: 'round-robin-1' },
];

test('mode hub starts at kickoff and returns an immutable activation descriptor', () => {
  const hub = createModeHub({ modes, initialId: 'kickoff' });

  assert.equal(hub.current(), 'kickoff');
  assert.deepEqual(hub.activate(), modes[0]);
  assert.equal(Object.isFrozen(hub.activate()), true);
});

test('mode hub selects modes and notifies only real changes', () => {
  const hub = createModeHub({ modes, initialId: 'kickoff' });
  const changes = [];
  hub.subscribe((modeId, previousId) => changes.push({ modeId, previousId }));

  hub.select('quick-draw');
  hub.select('quick-draw');

  assert.equal(hub.current(), 'quick-draw');
  assert.deepEqual(changes, [{ modeId: 'quick-draw', previousId: 'kickoff' }]);
});

test('mode hub steps in both directions and wraps at boundaries', () => {
  const hub = createModeHub({ modes, initialId: 'kickoff' });

  assert.equal(hub.step(-1), 'round-robin');
  assert.equal(hub.step(1), 'kickoff');
  assert.equal(hub.step(1), 'quick-draw');
});

test('mode hub rejects unknown IDs with MODE_UNKNOWN', () => {
  const hub = createModeHub({ modes, initialId: 'kickoff' });

  assert.throws(
    () => hub.select('career'),
    (error) => error instanceof ModeHubError && error.code === 'MODE_UNKNOWN',
  );
});

test('fresh controllers always start from the configured kickoff mode', () => {
  const first = createModeHub({ modes, initialId: 'kickoff' });
  first.select('round-robin');
  const second = createModeHub({ modes, initialId: 'kickoff' });

  assert.equal(first.current(), 'round-robin');
  assert.equal(second.current(), 'kickoff');
});
