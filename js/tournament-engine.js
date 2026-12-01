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

  function createKnockoutFromSlots(slots) {
    const size = slots.length;
    const totalRounds = Math.log2(size);
    const matches = [];
    let matchCounter = 1;
    for (let round = 1; round <= totalRounds; round += 1) {
      const count = size / 2 ** round;
      for (let slot = 0; slot < count; slot += 1) {
        const homePlayerId = round === 1 ? slots[slot * 2] : null;
        const awayPlayerId = round === 1 ? slots[slot * 2 + 1] : null;
        const isBye = round === 1 && Boolean(homePlayerId || awayPlayerId) && (!homePlayerId || !awayPlayerId);
        matches.push({
          id: `ko-${matchCounter++}`,
          round,
          slot,
          phase: getKnockoutPhaseName(count),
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
    return syncKnockoutPropagation({ format: 'knockout', totalRounds, matches, championId: null });
  }

  function createGroupKnockout({ players, pointRules = { win: 3, draw: 1, loss: 0 }, rng = Math.random }) {
    if (!Array.isArray(players) || ![4, 8, 12, 16].includes(players.length)) {
      throw new RangeError('Grupos + mata-mata exige 4, 8, 12 ou 16 jogadores.');
    }
    const shuffled = shuffle(players, rng);
    const groups = [];
    const matches = [];
    for (let index = 0; index < shuffled.length; index += 4) {
      const id = String.fromCharCode(65 + index / 4);
      const groupPlayers = shuffled.slice(index, index + 4);
      groups.push({ id, playerIds: groupPlayers.map((player) => player.id) });
      const schedule = createRoundRobin({ players: groupPlayers, legs: 1 });
      schedule.matches.forEach((match, matchIndex) => matches.push({
        ...match,
        id: `g-${id}-${matchIndex + 1}`,
        groupId: id,
        phase: `Grupo ${id} · ${match.phase}`,
      }));
    }
    return {
      format: 'group-knockout',
      stage: 'groups',
      players: players.map((player) => ({ ...player })),
      pointRules: { ...pointRules },
      groups,
      matches,
      qualifiedPlayerIds: [],
      knockout: null,
      championId: null,
    };
  }

  function calculateGroupStandings(tournament, groupId) {
    const group = tournament.groups.find((entry) => entry.id === groupId);
    if (!group) throw new RangeError('Grupo não encontrado.');
    return calculateStandings({
      players: tournament.players.filter((player) => group.playerIds.includes(player.id)),
      matches: tournament.matches.filter((match) => match.groupId === groupId),
      pointRules: tournament.pointRules,
    });
  }

  function pairingScore(ids, groupByPlayer) {
    let score = 0;
    for (let index = 0; index < ids.length; index += 2) {
      if (groupByPlayer.get(ids[index]) === groupByPlayer.get(ids[index + 1])) score += 1;
    }
    return score;
  }

  function bestPairing(ids, groupByPlayer) {
    if (ids.length <= 2) return [...ids];
    let best = [...ids];
    let bestScore = pairingScore(best, groupByPlayer);
    const [first, ...rest] = ids;
    rest.forEach((opponent, index) => {
      const remainder = rest.filter((_, itemIndex) => itemIndex !== index);
      const candidate = [first, opponent, ...bestPairing(remainder, groupByPlayer)];
      const score = pairingScore(candidate, groupByPlayer);
      if (score < bestScore) {
        best = candidate;
        bestScore = score;
      }
    });
    return best;
  }

  function advanceGroupKnockout(tournament) {
    if (tournament.stage !== 'groups' || tournament.matches.some((match) => match.status !== 'completed')) return tournament;
    const tables = tournament.groups.map((group) => calculateGroupStandings(tournament, group.id));
    const qualifiers = tables.flatMap((table) => table.slice(0, 2));
    const groupByPlayer = new Map(tournament.groups.flatMap((group) => group.playerIds.map((id) => [id, group.id])));
    const ranked = [...qualifiers].sort((a, b) =>
      b.points - a.points || b.wins - a.wins || b.goalDifference - a.goalDifference ||
      b.goalsFor - a.goalsFor || a.name.localeCompare(b.name, 'pt-BR'));
    tournament.qualifiedPlayerIds = ranked.map((row) => row.playerId);

    let slots;
    if (ranked.length === 6) {
      const groupWinners = tables.map((table) => table[0]).sort((a, b) =>
        b.points - a.points || b.wins - a.wins || b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor || a.name.localeCompare(b.name, 'pt-BR'));
      const byeIds = groupWinners.slice(0, 2).map((row) => row.playerId);
      const playing = bestPairing(ranked.map((row) => row.playerId).filter((id) => !byeIds.includes(id)), groupByPlayer);
      slots = [byeIds[0], null, playing[0], playing[1], byeIds[1], null, playing[2], playing[3]];
    } else {
      const winners = tables.map((table) => table[0].playerId);
      const runners = tables.map((table) => table[1].playerId).reverse();
      const seeded = winners.flatMap((winner, index) => [winner, runners[index]]);
      slots = bestPairing(seeded, groupByPlayer);
    }
    tournament.knockout = createKnockoutFromSlots(slots);
    tournament.stage = 'knockout';
    return tournament;
  }

  function createBestOfThree({ players }) {
    if (!Array.isArray(players) || players.length !== 2) {
      throw new RangeError('Melhor de 3 exige exatamente 2 jogadores.');
    }
    const [first, second] = players.map((player) => player.id);
    const pairs = [[first, second], [second, first], [first, second]];
    return {
      format: 'best-of-three',
      players: players.map((player) => ({ ...player })),
      matches: pairs.map(([homePlayerId, awayPlayerId], index) => ({
        id: `bo3-${index + 1}`,
        round: index + 1,
        phase: `Jogo ${index + 1}`,
        homePlayerId,
        awayPlayerId,
        homeTeamId: null,
        awayTeamId: null,
        homeScore: null,
        awayScore: null,
        penaltyWinnerId: null,
        winnerId: null,
        status: 'pending',
      })),
      seriesWins: { [first]: 0, [second]: 0 },
      championId: null,
    };
  }

  function canEditMatch(tournament, matchId) {
    if (tournament.format === 'round-robin') return Boolean(tournament.matches.find((match) => match.id === matchId));
    if (tournament.format === 'group-knockout') {
      if (tournament.matches.some((match) => match.id === matchId)) return tournament.stage === 'groups';
      return tournament.knockout ? canEditMatch(tournament.knockout, matchId) : false;
    }
    const match = tournament.matches.find((entry) => entry.id === matchId);
    if (!match) return false;
    if (tournament.format === 'best-of-three') {
      const index = tournament.matches.indexOf(match);
      if (match.status === 'cancelled') return false;
      const previousComplete = tournament.matches.slice(0, index).every((entry) => entry.status === 'completed');
      const noDependentResult = !tournament.matches.slice(index + 1).some((entry) => entry.status === 'completed');
      return previousComplete && noDependentResult;
    }
    if (tournament.format === 'king-of-hill') {
      const index = tournament.matches.indexOf(match);
      return !tournament.matches.slice(index + 1).some((entry) => entry.status === 'completed');
    }
    if (tournament.format === 'knockout') {
      let round = match.round;
      let slot = match.slot;
      while (round < tournament.totalRounds) {
        round += 1;
        slot = Math.floor(slot / 2);
        const dependent = tournament.matches.find((entry) => entry.round === round && entry.slot === slot);
        if (dependent?.status === 'completed') return false;
      }
    }
    return true;
  }

  function syncBestOfThree(series) {
    const ids = series.players.map((player) => player.id);
    series.seriesWins = Object.fromEntries(ids.map((id) => [id, 0]));
    series.championId = null;
    if (series.matches[2].status === 'cancelled') series.matches[2].status = 'pending';
    for (const match of series.matches) {
      if (match.status !== 'completed') continue;
      series.seriesWins[match.winnerId] += 1;
      if (series.seriesWins[match.winnerId] === 2) {
        series.championId = match.winnerId;
        const index = series.matches.indexOf(match);
        series.matches.slice(index + 1).forEach((remaining) => {
          if (remaining.status === 'pending') remaining.status = 'cancelled';
        });
        break;
      }
    }
    return series;
  }

  function createKingMatch(number, kingId, challengerId) {
    return {
      id: `koh-${number}`,
      round: number,
      phase: `Desafio ${number}`,
      homePlayerId: kingId,
      awayPlayerId: challengerId,
      homeTeamId: null,
      awayTeamId: null,
      homeScore: null,
      awayScore: null,
      penaltyWinnerId: null,
      winnerId: null,
      status: 'pending',
    };
  }

  function createKingOfHill({ players, targetWins = 3, rng = Math.random }) {
    if (!Array.isArray(players) || players.length < 3 || players.length > 16) {
      throw new RangeError('Rei da Mesa exige de 3 a 16 jogadores.');
    }
    if (!Number.isInteger(targetWins) || targetWins < 2 || targetWins > 5) {
      throw new RangeError('A meta deve ficar entre 2 e 5 vitórias.');
    }
    const order = shuffle(players, rng).map((player) => player.id);
    const currentKingId = order.shift();
    return {
      format: 'king-of-hill',
      players: players.map((player) => ({ ...player })),
      queue: order,
      currentKingId,
      targetWins,
      wins: Object.fromEntries(players.map((player) => [player.id, 0])),
      matches: [createKingMatch(1, currentKingId, order[0])],
      championId: null,
    };
  }

  function rollbackEditableKingResult(tournament, match) {
    if (match.status !== 'completed' || !match.winnerId) return;
    tournament.wins[match.winnerId] -= 1;
    tournament.championId = null;
    tournament.currentKingId = match.homePlayerId;
    const matchIndex = tournament.matches.indexOf(match);
    const hadGeneratedNext = tournament.matches.length > matchIndex + 1;
    tournament.matches.splice(matchIndex + 1);
    if (hadGeneratedNext) {
      tournament.queue.pop();
      tournament.queue.unshift(match.awayPlayerId);
    }
  }

  function recordMatchScore(tournament, matchId, { homeScore, awayScore, penaltyWinnerId = null }) {
    const hs = Number(homeScore);
    const as = Number(awayScore);
    if (!Number.isInteger(hs) || hs < 0 || !Number.isInteger(as) || as < 0) {
      throw new RangeError('Os placares devem ser inteiros não negativos.');
    }
    if (tournament.format === 'group-knockout' && tournament.knockout?.matches.some((match) => match.id === matchId)) {
      recordMatchScore(tournament.knockout, matchId, { homeScore: hs, awayScore: as, penaltyWinnerId });
      tournament.championId = tournament.knockout.championId;
      if (tournament.championId) tournament.stage = 'complete';
      return tournament;
    }
    const match = tournament.matches.find((m) => m.id === matchId);
    if (!match) throw new RangeError('Partida não encontrada.');

    if (!canEditMatch(tournament, matchId)) {
      const error = new Error('Este resultado está bloqueado por uma partida posterior.');
      error.code = 'RESULT_LOCKED';
      throw error;
    }
    if (match.status === 'cancelled') throw new RangeError('Partida cancelada.');

    const requiresWinner = ['knockout', 'best-of-three', 'king-of-hill'].includes(tournament.format);
    if (requiresWinner && hs === as && ![match.homePlayerId, match.awayPlayerId].includes(penaltyWinnerId)) {
      throw new RangeError('Empate eliminatório exige um participante como vencedor nos pênaltis.');
    }

    if (tournament.format === 'king-of-hill') rollbackEditableKingResult(tournament, match);

    match.homeScore = hs;
    match.awayScore = as;
    match.penaltyWinnerId = hs === as ? penaltyWinnerId : null;
    match.status = 'completed';

    if (tournament.format === 'knockout') {
      match.winnerId = hs > as ? match.homePlayerId : as > hs ? match.awayPlayerId : penaltyWinnerId;
      syncKnockoutPropagation(tournament);
    } else if (tournament.format === 'group-knockout') {
      advanceGroupKnockout(tournament);
    } else if (tournament.format === 'best-of-three') {
      match.winnerId = hs > as ? match.homePlayerId : as > hs ? match.awayPlayerId : penaltyWinnerId;
      syncBestOfThree(tournament);
    } else if (tournament.format === 'king-of-hill') {
      match.winnerId = hs > as ? match.homePlayerId : as > hs ? match.awayPlayerId : penaltyWinnerId;
      tournament.wins[match.winnerId] += 1;
      if (tournament.wins[match.winnerId] >= tournament.targetWins) {
        tournament.currentKingId = match.winnerId;
        tournament.championId = match.winnerId;
      } else {
        const challengerId = tournament.queue.shift();
        const loserId = match.winnerId === tournament.currentKingId ? challengerId : tournament.currentKingId;
        tournament.currentKingId = match.winnerId;
        tournament.queue.push(loserId);
        tournament.matches.push(createKingMatch(
          tournament.matches.length + 1,
          tournament.currentKingId,
          tournament.queue[0],
        ));
      }
    }

    return tournament;
  }

  return Object.freeze({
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
  });
});
