(function initStorage(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaStorage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createStorageApi() {
  const STORAGE_KEY = 'fifa-offline:v1';
  const VERSION = 1;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function uniqueKnownIds(ids, knownIds) {
    const known = new Set(knownIds);
    return [...new Set(Array.isArray(ids) ? ids : [])].filter((id) => known.has(id));
  }

  function createDefaultState(teamIds) {
    const ids = [...new Set(teamIds)];
    return {
      version: VERSION,
      players: [
        { id: 'player-1', name: 'Jogador 1' },
        { id: 'player-2', name: 'Jogador 2' },
      ],
      category: 'todos',
      search: '',
      country: 'todos',
      tier: 'todos',
      enabledIds: [...ids],
      selectedIds: [...ids],
      teamsPerPlayer: 1,
      quickDrawHistory: [],
    };
  }

  function sanitizeState(candidate, teamIds) {
    const defaults = createDefaultState(teamIds);
    if (!candidate || typeof candidate !== 'object') return defaults;

    const enabledIds = uniqueKnownIds(candidate.enabledIds, teamIds);
    const enabled = new Set(enabledIds);
    const selectedIds = uniqueKnownIds(candidate.selectedIds, teamIds).filter((id) => enabled.has(id));
    const players = Array.isArray(candidate.players)
      ? candidate.players
        .filter((player) => player && typeof player === 'object')
        .map((player, index) => ({
          id: typeof player.id === 'string' && player.id ? player.id : `player-${index + 1}`,
          name: typeof player.name === 'string' ? player.name : '',
        }))
      : [];

    return {
      version: VERSION,
      players: players.length >= 2 ? players : defaults.players,
      category: ['todos', 'clube', 'selecao'].includes(candidate.category)
        ? candidate.category
        : defaults.category,
      search: typeof candidate.search === 'string' ? candidate.search : defaults.search,
      country: typeof candidate.country === 'string' ? candidate.country : defaults.country,
      tier: ['todos', 'elite', 'competitivo', 'desafio'].includes(candidate.tier)
        ? candidate.tier
        : defaults.tier,
      enabledIds,
      selectedIds,
      teamsPerPlayer:
        Number.isInteger(candidate.teamsPerPlayer) && candidate.teamsPerPlayer >= 1 && candidate.teamsPerPlayer <= 3
          ? candidate.teamsPerPlayer
          : defaults.teamsPerPlayer,
      quickDrawHistory: Array.isArray(candidate.quickDrawHistory)
        ? clone(candidate.quickDrawHistory.slice(-50))
        : [],
    };
  }

  function loadState(storage, teamIds) {
    const fallback = createDefaultState(teamIds);
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null) return { ok: true, state: fallback, warning: null };
      let candidate;
      try {
        candidate = JSON.parse(raw);
      } catch (_error) {
        return { ok: false, state: fallback, warning: 'STORAGE_INVALID' };
      }
      if (!candidate || candidate.version !== VERSION) {
        return { ok: false, state: fallback, warning: 'STORAGE_VERSION' };
      }
      return { ok: true, state: sanitizeState(candidate, teamIds), warning: null };
    } catch (_error) {
      return { ok: false, state: fallback, warning: 'STORAGE_UNAVAILABLE' };
    }
  }

  function saveState(storage, state) {
    const safeState = clone(state);
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(safeState));
      return { ok: true, state: safeState, warning: null };
    } catch (_error) {
      return { ok: false, state: safeState, warning: 'STORAGE_UNAVAILABLE' };
    }
  }

  function resetTeamState(state, teamIds) {
    const ids = [...new Set(teamIds)];
    return {
      ...clone(state),
      enabledIds: [...ids],
      selectedIds: [...ids],
    };
  }

  function appendQuickDrawHistory(state, result) {
    return {
      ...clone(state),
      quickDrawHistory: [...(state.quickDrawHistory || []), clone(result)].slice(-50),
    };
  }

  return Object.freeze({
    STORAGE_KEY,
    createDefaultState,
    sanitizeState,
    loadState,
    saveState,
    resetTeamState,
    appendQuickDrawHistory,
  });
});

