(function initTournament(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaTournament = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createTournamentApi() {
  function shuffle(items, rng = Math.random) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function createRoundRobin({ players, legs = 1 }) {
    if (!Array.isArray(players) || players.length < 2) {
      throw new RangeError('São necessários pelo menos 2 jogadores.');
    }
    const list = players.map((p) => p.id);
    const hasBye = list.length % 2 === 1;
    if (hasBye) list.push(null);

    const n = list.length;
    const roundsPerLeg = n - 1;
    const half = n / 2;
    const matches = [];
    let matchCounter = 1;

    const rotating = [...list];
    const firstLegRounds = [];

    for (let r = 0; r < roundsPerLeg; r += 1) {
      const pairs = [];
      for (let i = 0; i < half; i += 1) {
        const a = rotating[i];
        const b = rotating[n - 1 - i];
        if (a !== null && b !== null) {
          pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
        }
      }
      firstLegRounds.push(pairs);
      const last = rotating.pop();
      rotating.splice(1, 0, last);
    }

    firstLegRounds.forEach((pairs, rIdx) => {
      pairs.forEach(([homePlayerId, awayPlayerId]) => {
        matches.push({
          id: `rr-${matchCounter++}`,
          round: rIdx + 1,
          phase: `Rodada ${rIdx + 1}`,
          homePlayerId,
          awayPlayerId,
          homeTeamId: null,
          awayTeamId: null,
          homeScore: null,
          awayScore: null,
          penaltyWinnerId: null,
          status: 'pending',
        });
      });
    });

    if (legs === 2) {
      firstLegRounds.forEach((pairs, rIdx) => {
        const roundNum = roundsPerLeg + rIdx + 1;
        pairs.forEach(([homePlayerId, awayPlayerId]) => {
          matches.push({
            id: `rr-${matchCounter++}`,
            round: roundNum,
            phase: `Rodada ${roundNum}`,
            homePlayerId: awayPlayerId,
            awayPlayerId: homePlayerId,
            homeTeamId: null,
            awayTeamId: null,
            homeScore: null,
            awayScore: null,
            penaltyWinnerId: null,
            status: 'pending',
          });
        });
      });
    }

    return { format: 'round-robin', legs, matches };
  }

  function calculateStandings({ players, matches, pointRules = { win: 3, draw: 1, loss: 0 } }) {
    const table = new Map(
      players.map((p) => [
        p.id,
        {
          playerId: p.id,
          name: p.name,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          goalDifference: 0,
          points: 0,
        },
      ]),
    );

    for (const m of matches) {
      if (m.status !== 'completed') continue;
      const home = table.get(m.homePlayerId);
      const away = table.get(m.awayPlayerId);
      if (!home || !away) continue;

      const hs = Number(m.homeScore);
      const as = Number(m.awayScore);
      home.played += 1;
      away.played += 1;
      home.goalsFor += hs;
      home.goalsAgainst += as;
      away.goalsFor += as;
      away.goalsAgainst += hs;

      if (hs > as) {
        home.wins += 1;
        home.points += pointRules.win;
        away.losses += 1;
        away.points += pointRules.loss;
      } else if (as > hs) {
        away.wins += 1;
        away.points += pointRules.win;
        home.losses += 1;
        home.points += pointRules.loss;
      } else {
        home.draws += 1;
        away.draws += 1;
        home.points += pointRules.draw;
        away.points += pointRules.draw;
      }
    }

    const rows = [...table.values()].map((r) => ({
      ...r,
      goalDifference: r.goalsFor - r.goalsAgainst,
    }));

    rows.sort(
      (a, b) =>
        b.points - a.points ||
        b.wins - a.wins ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        a.name.localeCompare(b.name, 'pt-BR'),
    );

    return rows.map((row, idx) => ({ ...row, position: idx + 1 }));
  }

  function getKnockoutPhaseName(matchesInRound) {
    if (matchesInRound === 1) return 'Final';
    if (matchesInRound === 2) return 'Semifinal';
    if (matchesInRound === 4) return 'Quartas de Final';
    if (matchesInRound === 8) return 'Oitavas de Final';
    return `Fase (${matchesInRound * 2} jogadores)`;
  }

  function createKnockout({ players, rng = Math.random }) {
    if (!Array.isArray(players) || players.length < 2) {
      throw new RangeError('São necessários pelo menos 2 jogadores.');
    }
    const shuffled = shuffle(players, rng).map((p) => p.id);
    let size = 2;
    while (size < shuffled.length) size *= 2;
    while (shuffled.length < size) shuffled.push(null);

    const totalRounds = Math.log2(size);
    const matches = [];
    let matchCounter = 1;

    for (let r = 1; r <= totalRounds; r += 1) {
      const count = size / 2 ** r;
      const phase = getKnockoutPhaseName(count);
      for (let slot = 0; slot < count; slot += 1) {
        const homePlayerId = r === 1 ? shuffled[slot * 2] : null;
        const awayPlayerId = r === 1 ? shuffled[slot * 2 + 1] : null;
        const isBye = r === 1 && (homePlayerId === null || awayPlayerId === null);
        matches.push({
          id: `ko-${matchCounter++}`,
          round: r,
          slot,
          phase,
          homePlayerId,
          awayPlayerId,
          homeTeamId: null,
          awayTeamId: null,
          homeScore: null,
          awayScore: null,
          penaltyWinnerId: null,
          winnerId: isBye ? homePlayerId || awayPlayerId : null,
          status: isBye ? 'bye' : 'pending',
        });
      }
    }

    const bracket = { format: 'knockout', totalRounds, matches, championId: null };
    syncKnockoutPropagation(bracket);
    return bracket;
  }

  function syncKnockoutPropagation(bracket) {
    const byRoundSlot = new Map(bracket.matches.map((m) => [`${m.round}-${m.slot}`, m]));
    for (let r = 1; r < bracket.totalRounds; r += 1) {
      const roundMatches = bracket.matches.filter((m) => m.round === r);
      for (const m of roundMatches) {
        const nextMatch = byRoundSlot.get(`${r + 1}-${Math.floor(m.slot / 2)}`);
        if (!nextMatch) continue;
        if (m.slot % 2 === 0) nextMatch.homePlayerId = m.winnerId || null;
        else nextMatch.awayPlayerId = m.winnerId || null;
      }
    }
    const finalMatch = bracket.matches.find((m) => m.round === bracket.totalRounds);
    bracket.championId = finalMatch ? finalMatch.winnerId : null;
    return bracket;
  }

  function recordMatchScore(tournament, matchId, { homeScore, awayScore, penaltyWinnerId = null }) {
    const hs = Number(homeScore);
    const as = Number(awayScore);
    if (!Number.isInteger(hs) || hs < 0 || !Number.isInteger(as) || as < 0) {
      throw new RangeError('Os placares devem ser inteiros não negativos.');
    }
    const match = tournament.matches.find((m) => m.id === matchId);
    if (!match) throw new RangeError('Partida não encontrada.');

    if (tournament.format === 'knockout' && hs === as && !penaltyWinnerId) {
      throw new RangeError('Empate no mata-mata exige vencedor nos pênaltis.');
    }

    match.homeScore = hs;
    match.awayScore = as;
    match.penaltyWinnerId = hs === as ? penaltyWinnerId : null;
    match.status = 'completed';

    if (tournament.format === 'knockout') {
      match.winnerId = hs > as ? match.homePlayerId : as > hs ? match.awayPlayerId : penaltyWinnerId;
      syncKnockoutPropagation(tournament);
    }

    return tournament;
  }

  return Object.freeze({
    createRoundRobin,
    calculateStandings,
    createKnockout,
    recordMatchScore,
  });
});
