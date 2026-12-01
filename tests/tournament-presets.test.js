const test = require('node:test');
const assert = require('node:assert/strict');

const { TournamentPresetError, resolvePresetActivation } = require('../js/tournament-presets.js');

test('non-tournament modes navigate directly', () => {
  assert.deepEqual(resolvePresetActivation({ modeId: 'kickoff', hasActiveTournament: false }), {
    action: 'navigate', destination: 'kickoff',
  });
  assert.deepEqual(resolvePresetActivation({ modeId: 'quick-draw', hasActiveTournament: false }), {
    action: 'navigate', destination: 'sorteio',
  });
});

test('tournament mode applies its allowed preset when no tournament is active', () => {
  assert.deepEqual(resolvePresetActivation({ modeId: 'group-knockout', hasActiveTournament: false }), {
    action: 'apply-preset', destination: 'campeonatos', preset: 'group-knockout',
  });
});

test('active tournament is resumed without exposing a replacement preset', () => {
  assert.deepEqual(resolvePresetActivation({ modeId: 'best-of-three', hasActiveTournament: true }), {
    action: 'resume-active', destination: 'campeonatos',
  });
});

test('unknown modes are rejected with a typed error', () => {
  assert.throws(
    () => resolvePresetActivation({ modeId: 'career', hasActiveTournament: false }),
    (error) => error instanceof TournamentPresetError && error.code === 'MODE_UNKNOWN',
  );
});
