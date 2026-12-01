(function initTournamentPresets(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ArenaTournamentPresets = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createPresetApi() {
  class TournamentPresetError extends Error {
    constructor(code, details = {}) {
      super(code);
      this.name = 'TournamentPresetError';
      this.code = code;
      this.details = details;
    }
  }

  const directModes = Object.freeze({ kickoff: 'kickoff', 'quick-draw': 'sorteio' });
  const tournamentModes = Object.freeze({
    'round-robin': 'round-robin-1',
    knockout: 'knockout',
    'group-knockout': 'group-knockout',
    'best-of-three': 'best-of-three',
    'king-of-hill': 'king-of-hill',
  });
  const allowedPresets = new Set(Object.values(tournamentModes));

  function createPendingPresetState() {
    let value = null;
    return Object.freeze({
      current: () => value,
      set(preset) {
        if (!allowedPresets.has(preset)) throw new TournamentPresetError('PRESET_UNKNOWN', { preset });
        value = preset;
        return value;
      },
      clear() {
        value = null;
      },
    });
  }

  function resolvePresetActivation({ modeId, hasActiveTournament }) {
    if (directModes[modeId]) return Object.freeze({ action: 'navigate', destination: directModes[modeId] });
    const preset = tournamentModes[modeId];
    if (!preset) throw new TournamentPresetError('MODE_UNKNOWN', { modeId });
    if (hasActiveTournament) return Object.freeze({ action: 'resume-active', destination: 'campeonatos' });
    return Object.freeze({ action: 'apply-preset', destination: 'campeonatos', preset });
  }

  return Object.freeze({ TournamentPresetError, createPendingPresetState, resolvePresetActivation });
});
