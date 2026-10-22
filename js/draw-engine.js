(function initDrawEngine(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaDraw = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createDrawEngine() {
  class DrawValidationError extends Error {
    constructor(code, details = {}) {
      super(code);
      this.name = 'DrawValidationError';
      this.code = code;
      this.details = details;
    }
  }

  function normalizePlayerName(name) {
    return String(name ?? '')
      .normalize('NFC')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function validatePlayers(names) {
    if (!Array.isArray(names) || names.length < 2) {
      throw new DrawValidationError('PLAYERS_MIN', { minimum: 2 });
    }

    const players = names.map(normalizePlayerName);
    const emptyIndex = players.findIndex((name) => !name);
    if (emptyIndex !== -1) {
      throw new DrawValidationError('PLAYER_EMPTY', { index: emptyIndex });
    }

    const seen = new Map();
    for (let index = 0; index < players.length; index += 1) {
      const comparisonKey = players[index].toLocaleLowerCase('pt-BR');
      if (seen.has(comparisonKey)) {
        throw new DrawValidationError('PLAYER_DUPLICATE', {
          firstIndex: seen.get(comparisonKey),
          duplicateIndex: index,
        });
      }
      seen.set(comparisonKey, index);
    }

    return players;
  }

  function getEligibleTeams(teams, enabledIds, selectedIds) {
    const enabled = enabledIds instanceof Set ? enabledIds : new Set(enabledIds || []);
    const selected = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || []);
    return teams.filter((team) => enabled.has(team.id) && selected.has(team.id));
  }

  function shuffle(items, rng = Math.random) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(rng() * (index + 1));
      [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
    }
    return shuffled;
  }

  function allocateTeams({ players, teams, teamsPerPlayer, rng = Math.random }) {
    const normalizedPlayers = validatePlayers(players);
    if (!Number.isInteger(teamsPerPlayer) || teamsPerPlayer < 1 || teamsPerPlayer > 3) {
      throw new DrawValidationError('TEAMS_PER_PLAYER', { minimum: 1, maximum: 3 });
    }

    const required = normalizedPlayers.length * teamsPerPlayer;
    const available = Array.isArray(teams) ? teams.length : 0;
    if (available < required) {
      throw new DrawValidationError('TEAMS_INSUFFICIENT', {
        required,
        available,
        missing: required - available,
      });
    }

    const shuffled = shuffle(teams, rng);
    const assignments = normalizedPlayers.map((player) => ({ player, teams: [] }));
    const drawOrder = [];
    let teamIndex = 0;

    for (let slotIndex = 0; slotIndex < teamsPerPlayer; slotIndex += 1) {
      for (let playerIndex = 0; playerIndex < normalizedPlayers.length; playerIndex += 1) {
        const team = shuffled[teamIndex];
        teamIndex += 1;
        assignments[playerIndex].teams.push(team);
        drawOrder.push({ playerIndex, slotIndex, team });
      }
    }

    return { assignments, drawOrder };
  }

  return Object.freeze({
    DrawValidationError,
    normalizePlayerName,
    validatePlayers,
    getEligibleTeams,
    shuffle,
    allocateTeams,
  });
});

